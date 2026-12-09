use esp_hal::Blocking;
use esp_hal::i2c::master::{Error as I2cError, I2c, Operation};
use esp_hal::time::{Duration, Instant};

pub const DEFAULT_ADDRESS: u8 = 0x29;
const MODEL_ID: u8 = 0xB4;
// A single-shot range measurement takes at most about 15 ms.
const RANGE_TIMEOUT: Duration = Duration::from_millis(100);

const IDENTIFICATION_MODEL_ID: u16 = 0x000;
const SYSTEM_INTERRUPT_CLEAR: u16 = 0x015;
const SYSTEM_FRESH_OUT_OF_RESET: u16 = 0x016;
const SYSRANGE_START: u16 = 0x018;
const SYSRANGE_MAX_CONVERGENCE_TIME: u16 = 0x01C;
const SYSRANGE_RANGE_CHECK_ENABLES: u16 = 0x02D;
const RESULT_RANGE_STATUS: u16 = 0x04D;
const RESULT_INTERRUPT_STATUS_GPIO: u16 = 0x04F;
const RESULT_RANGE_VAL: u16 = 0x062;

const RANGE_INTERRUPT_MASK: u8 = 0x07;
const RANGE_NEW_SAMPLE_READY: u8 = 0x04;
const CLEAR_ALL_INTERRUPTS: u8 = 0x07;
const SNR_CHECK_ENABLE: u8 = 0x10;
const EARLY_CONVERGENCE_ENABLE: u8 = 0x01;
const MAX_CONVERGENCE_TIME_MS: u8 = 63;

// Mandatory private register settings from ST application note AN4545.
const PRIVATE_SETTINGS: [(u16, u8); 30] = [
    (0x0207, 0x01),
    (0x0208, 0x01),
    (0x0096, 0x00),
    (0x0097, 0xFD),
    (0x00E3, 0x01),
    (0x00E4, 0x03),
    (0x00E5, 0x02),
    (0x00E6, 0x01),
    (0x00E7, 0x03),
    (0x00F5, 0x02),
    (0x00D9, 0x05),
    (0x00DB, 0xCE),
    (0x00DC, 0x03),
    (0x00DD, 0xF8),
    (0x009F, 0x00),
    (0x00A3, 0x3C),
    (0x00B7, 0x00),
    (0x00BB, 0x3C),
    (0x00B2, 0x09),
    (0x00CA, 0x09),
    (0x0198, 0x01),
    (0x01B0, 0x17),
    (0x01AD, 0x00),
    (0x00FF, 0x05),
    (0x0100, 0x05),
    (0x0199, 0x05),
    (0x01A6, 0x1B),
    (0x01AC, 0x3E),
    (0x01A7, 0x1F),
    (0x0030, 0x00),
];

// Recommended public register settings from ST application note AN4545.
const RECOMMENDED_SETTINGS: [(u16, u8); 9] = [
    (0x0011, 0x10),
    (0x010A, 0x30),
    (0x003F, 0x46),
    (0x0031, 0xFF),
    (0x0040, 0x63),
    (0x002E, 0x01),
    (0x001B, 0x09),
    (0x003E, 0x31),
    (0x0014, 0x24),
];

type Bus = I2c<'static, Blocking>;

#[derive(Clone, Copy, Debug, defmt::Format)]
pub enum Error {
    I2c(I2cError),
    Timeout,
    Range(RangeError),
}

/// Error codes from `RESULT__RANGE_STATUS`, named after table 12 of the VL6180X datasheet.
#[derive(Clone, Copy, Debug, PartialEq, defmt::Format)]
pub enum RangeError {
    /// Codes 1 to 5, only on power-up; no measurement is possible.
    System(u8),
    /// Too little signal after 0.5 ms to converge within the max convergence time.
    EarlyConvergenceEstimate,
    /// No convergence within the max convergence time.
    MaxConvergence,
    RangeIgnore,
    /// More ambient light than signal.
    SignalToNoise,
    RawRangeUnderflow,
    /// Target detected beyond about 200 mm.
    RawRangeOverflow,
    RangeUnderflow,
    RangeOverflow,
    Unknown(u8),
}

impl RangeError {
    fn from_code(code: u8) -> Self {
        match code {
            1..=5 => Self::System(code),
            6 => Self::EarlyConvergenceEstimate,
            7 => Self::MaxConvergence,
            8 => Self::RangeIgnore,
            11 => Self::SignalToNoise,
            12 => Self::RawRangeUnderflow,
            13 => Self::RawRangeOverflow,
            14 => Self::RangeUnderflow,
            15 => Self::RangeOverflow,
            _ => Self::Unknown(code),
        }
    }

    pub fn code(self) -> u8 {
        match self {
            Self::System(code) | Self::Unknown(code) => code,
            Self::EarlyConvergenceEstimate => 6,
            Self::MaxConvergence => 7,
            Self::RangeIgnore => 8,
            Self::SignalToNoise => 11,
            Self::RawRangeUnderflow => 12,
            Self::RawRangeOverflow => 13,
            Self::RangeUnderflow => 14,
            Self::RangeOverflow => 15,
        }
    }
}

impl From<I2cError> for Error {
    fn from(error: I2cError) -> Self {
        Self::I2c(error)
    }
}

pub struct Vl6180x<'a> {
    bus: &'a mut Bus,
    address: u8,
}

impl<'a> Vl6180x<'a> {
    pub fn new(bus: &'a mut Bus, address: u8) -> Self {
        Self { bus, address }
    }

    pub fn is_alive(&mut self) -> Result<bool, Error> {
        Ok(self.read(IDENTIFICATION_MODEL_ID)? == MODEL_ID)
    }

    pub fn init(&mut self) -> Result<(), Error> {
        if self.read(SYSTEM_FRESH_OUT_OF_RESET)? == 1 {
            self.write_all(&PRIVATE_SETTINGS)?;
            self.write(SYSTEM_FRESH_OUT_OF_RESET, 0)?;
        }
        self.write_all(&RECOMMENDED_SETTINGS)?;
        self.allow_weak_returns()
    }

    /// The bin floor lies beyond the rated 100 mm and reflects little, so the SNR (error 11)
    /// and early convergence (error 6) checks abort before enough signal is collected.
    fn allow_weak_returns(&mut self) -> Result<(), Error> {
        let enables = self.read(SYSRANGE_RANGE_CHECK_ENABLES)?;
        let enables = enables & !(SNR_CHECK_ENABLE | EARLY_CONVERGENCE_ENABLE);
        self.write(SYSRANGE_RANGE_CHECK_ENABLES, enables)?;
        self.write(SYSRANGE_MAX_CONVERGENCE_TIME, MAX_CONVERGENCE_TIME_MS)
    }

    pub fn measure_range_mm(&mut self) -> Result<u8, Error> {
        self.write(SYSRANGE_START, 0x01)?;
        self.wait_for_range()?;
        let range = self.read(RESULT_RANGE_VAL)?;
        let error_code = self.read(RESULT_RANGE_STATUS)? >> 4;
        self.write(SYSTEM_INTERRUPT_CLEAR, CLEAR_ALL_INTERRUPTS)?;
        match error_code {
            0 => Ok(range),
            code => Err(Error::Range(RangeError::from_code(code))),
        }
    }

    fn wait_for_range(&mut self) -> Result<(), Error> {
        let start = Instant::now();
        while self.read(RESULT_INTERRUPT_STATUS_GPIO)? & RANGE_INTERRUPT_MASK
            != RANGE_NEW_SAMPLE_READY
        {
            if start.elapsed() > RANGE_TIMEOUT {
                return Err(Error::Timeout);
            }
        }
        Ok(())
    }

    fn write_all(&mut self, settings: &[(u16, u8)]) -> Result<(), Error> {
        settings
            .iter()
            .try_for_each(|&(register, value)| self.write(register, value))
    }

    fn read(&mut self, register: u16) -> Result<u8, Error> {
        let mut value = [0];
        self.bus
            .write_read(self.address, &register.to_be_bytes(), &mut value)?;
        Ok(value[0])
    }

    fn write(&mut self, register: u16, value: u8) -> Result<(), Error> {
        let register = register.to_be_bytes();
        self.bus.transaction(
            self.address,
            &mut [Operation::Write(&register), Operation::Write(&[value])],
        )?;
        Ok(())
    }
}
