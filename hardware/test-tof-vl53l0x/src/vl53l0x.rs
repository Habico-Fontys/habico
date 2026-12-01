//! Register-level VL53L0X driver. ST only documents the init and calibration
//! sequence through its C API; this follows the port of it in Pololu's
//! VL53L0X Arduino library.

use esp_hal::Blocking;
use esp_hal::i2c::master::{Error as I2cError, I2c};
use esp_hal::time::{Duration, Instant};

pub const DEFAULT_ADDRESS: u8 = 0x29;
const MODEL_ID: u8 = 0xEE;
const TIMEOUT: Duration = Duration::from_millis(500);
const OUT_OF_RANGE_MM: u16 = 8190;

const SYSRANGE_START: u8 = 0x00;
const SYSTEM_SEQUENCE_CONFIG: u8 = 0x01;
const SYSTEM_INTERRUPT_CONFIG_GPIO: u8 = 0x0A;
const SYSTEM_INTERRUPT_CLEAR: u8 = 0x0B;
const RESULT_INTERRUPT_STATUS: u8 = 0x13;
const RESULT_RANGE_MM: u8 = 0x1E;
const ALGO_PHASECAL_LIM: u8 = 0x30;
const ALGO_PHASECAL_CONFIG_TIMEOUT: u8 = 0x30;
const GLOBAL_CONFIG_VCSEL_WIDTH: u8 = 0x32;
const FINAL_RANGE_CONFIG_MIN_COUNT_RATE_RTN_LIMIT: u8 = 0x44;
const MSRC_CONFIG_TIMEOUT_MACROP: u8 = 0x46;
const FINAL_RANGE_CONFIG_VALID_PHASE_LOW: u8 = 0x47;
const FINAL_RANGE_CONFIG_VALID_PHASE_HIGH: u8 = 0x48;
const DYNAMIC_SPAD_NUM_REQUESTED_REF_SPAD: u8 = 0x4E;
const DYNAMIC_SPAD_REF_EN_START_OFFSET: u8 = 0x4F;
const PRE_RANGE_CONFIG_VCSEL_PERIOD: u8 = 0x50;
const PRE_RANGE_CONFIG_TIMEOUT_MACROP_HI: u8 = 0x51;
const PRE_RANGE_CONFIG_VALID_PHASE_LOW: u8 = 0x56;
const PRE_RANGE_CONFIG_VALID_PHASE_HIGH: u8 = 0x57;
const MSRC_CONFIG_CONTROL: u8 = 0x60;
const FINAL_RANGE_CONFIG_VCSEL_PERIOD: u8 = 0x70;
const FINAL_RANGE_CONFIG_TIMEOUT_MACROP_HI: u8 = 0x71;
const GPIO_HV_MUX_ACTIVE_HIGH: u8 = 0x84;
const VHV_CONFIG_PAD_SCL_SDA_EXTSUP_HV: u8 = 0x89;
const GLOBAL_CONFIG_SPAD_ENABLES_REF_0: u8 = 0xB0;
const GLOBAL_CONFIG_REF_EN_START_SELECT: u8 = 0xB6;
const IDENTIFICATION_MODEL_ID: u8 = 0xC0;

// Long range mode from ST's VL53L0X datasheet: reaches up to 2 m in the dark,
// at the cost of more noise and sensitivity to ambient light.
const LONG_RANGE_SIGNAL_RATE_LIMIT_MCPS: f32 = 0.1;
const LONG_RANGE_PRE_RANGE_VCSEL_PCLKS: u8 = 18;
const LONG_RANGE_FINAL_RANGE_VCSEL_PCLKS: u8 = 14;

const DEFAULT_SIGNAL_RATE_LIMIT_MCPS: f32 = 0.25;
const MIN_TIMING_BUDGET_US: u32 = 20_000;
const START_OVERHEAD_US: u32 = 1910;
const END_OVERHEAD_US: u32 = 960;
const MSRC_OVERHEAD_US: u32 = 660;
const TCC_OVERHEAD_US: u32 = 590;
const DSS_OVERHEAD_US: u32 = 690;
const PRE_RANGE_OVERHEAD_US: u32 = 660;
const FINAL_RANGE_OVERHEAD_US: u32 = 550;

#[rustfmt::skip]
const TUNING_SETTINGS: [(u8, u8); 80] = [
    (0xFF, 0x01), (0x00, 0x00), (0xFF, 0x00), (0x09, 0x00), (0x10, 0x00),
    (0x11, 0x00), (0x24, 0x01), (0x25, 0xFF), (0x75, 0x00), (0xFF, 0x01),
    (0x4E, 0x2C), (0x48, 0x00), (0x30, 0x20), (0xFF, 0x00), (0x30, 0x09),
    (0x54, 0x00), (0x31, 0x04), (0x32, 0x03), (0x40, 0x83), (0x46, 0x25),
    (0x60, 0x00), (0x27, 0x00), (0x50, 0x06), (0x51, 0x00), (0x52, 0x96),
    (0x56, 0x08), (0x57, 0x30), (0x61, 0x00), (0x62, 0x00), (0x64, 0x00),
    (0x65, 0x00), (0x66, 0xA0), (0xFF, 0x01), (0x22, 0x32), (0x47, 0x14),
    (0x49, 0xFF), (0x4A, 0x00), (0xFF, 0x00), (0x7A, 0x0A), (0x7B, 0x00),
    (0x78, 0x21), (0xFF, 0x01), (0x23, 0x34), (0x42, 0x00), (0x44, 0xFF),
    (0x45, 0x26), (0x46, 0x05), (0x40, 0x40), (0x0E, 0x06), (0x20, 0x1A),
    (0x43, 0x40), (0xFF, 0x00), (0x34, 0x03), (0x35, 0x44), (0xFF, 0x01),
    (0x31, 0x04), (0x4B, 0x09), (0x4C, 0x05), (0x4D, 0x04), (0xFF, 0x00),
    (0x44, 0x00), (0x45, 0x20), (0x47, 0x08), (0x48, 0x28), (0x67, 0x00),
    (0x70, 0x04), (0x71, 0x01), (0x72, 0xFE), (0x76, 0x00), (0x77, 0x00),
    (0xFF, 0x01), (0x0D, 0x01), (0xFF, 0x00), (0x80, 0x01), (0x01, 0xF8),
    (0xFF, 0x01), (0x8E, 0x01), (0x00, 0x01), (0xFF, 0x00), (0x80, 0x00),
];

type Bus = I2c<'static, Blocking>;

#[derive(Clone, Copy, Debug, defmt::Format)]
pub enum Error {
    I2c(I2cError),
    Timeout,
    InvalidTimingBudget,
    OutOfRange,
}

impl From<I2cError> for Error {
    fn from(error: I2cError) -> Self {
        Self::I2c(error)
    }
}

#[derive(Clone, Copy)]
enum VcselPeriod {
    PreRange,
    FinalRange,
}

struct SequenceSteps {
    tcc: bool,
    msrc: bool,
    dss: bool,
    pre_range: bool,
    final_range: bool,
}

struct SequenceTimeouts {
    pre_range_mclks: u32,
    msrc_dss_tcc_us: u32,
    pre_range_us: u32,
    final_range_us: u32,
}

pub struct Vl53l0x<'a> {
    bus: &'a mut Bus,
    address: u8,
    stop_variable: u8,
    timing_budget_us: u32,
}

impl<'a> Vl53l0x<'a> {
    pub fn new(bus: &'a mut Bus, address: u8) -> Self {
        Self {
            bus,
            address,
            stop_variable: 0,
            timing_budget_us: 0,
        }
    }

    pub fn is_alive(&mut self) -> Result<bool, Error> {
        Ok(self.read(IDENTIFICATION_MODEL_ID)? == MODEL_ID)
    }

    pub fn init(&mut self) -> Result<(), Error> {
        self.init_data()?;
        self.init_static()?;
        self.calibrate()?;
        self.set_long_range()
    }

    pub fn measure_range_mm(&mut self) -> Result<u16, Error> {
        self.write_all(&[
            (0x80, 0x01),
            (0xFF, 0x01),
            (0x00, 0x00),
            (0x91, self.stop_variable),
            (0x00, 0x01),
            (0xFF, 0x00),
            (0x80, 0x00),
        ])?;
        self.write(SYSRANGE_START, 0x01)?;
        self.wait_until(SYSRANGE_START, |value| value & 0x01 == 0)?;
        self.wait_until(RESULT_INTERRUPT_STATUS, |value| value & 0x07 != 0)?;
        let range = self.read16(RESULT_RANGE_MM)?;
        self.write(SYSTEM_INTERRUPT_CLEAR, 0x01)?;
        match range {
            OUT_OF_RANGE_MM.. => Err(Error::OutOfRange),
            range => Ok(range),
        }
    }

    fn init_data(&mut self) -> Result<(), Error> {
        let pad = self.read(VHV_CONFIG_PAD_SCL_SDA_EXTSUP_HV)?;
        self.write(VHV_CONFIG_PAD_SCL_SDA_EXTSUP_HV, pad | 0x01)?;
        self.write_all(&[(0x88, 0x00), (0x80, 0x01), (0xFF, 0x01), (0x00, 0x00)])?;
        self.stop_variable = self.read(0x91)?;
        self.write_all(&[(0x00, 0x01), (0xFF, 0x00), (0x80, 0x00)])?;
        let msrc = self.read(MSRC_CONFIG_CONTROL)?;
        self.write(MSRC_CONFIG_CONTROL, msrc | 0x12)?;
        self.set_signal_rate_limit(DEFAULT_SIGNAL_RATE_LIMIT_MCPS)?;
        self.write(SYSTEM_SEQUENCE_CONFIG, 0xFF)
    }

    fn init_static(&mut self) -> Result<(), Error> {
        self.configure_reference_spads()?;
        self.write_all(&TUNING_SETTINGS)?;
        self.write(SYSTEM_INTERRUPT_CONFIG_GPIO, 0x04)?;
        let mux = self.read(GPIO_HV_MUX_ACTIVE_HIGH)?;
        self.write(GPIO_HV_MUX_ACTIVE_HIGH, mux & !0x10)?;
        self.write(SYSTEM_INTERRUPT_CLEAR, 0x01)?;
        self.timing_budget_us = self.measurement_timing_budget()?;
        self.write(SYSTEM_SEQUENCE_CONFIG, 0xE8)?;
        self.set_measurement_timing_budget(self.timing_budget_us)
    }

    fn calibrate(&mut self) -> Result<(), Error> {
        self.write(SYSTEM_SEQUENCE_CONFIG, 0x01)?;
        self.single_ref_calibration(0x40)?;
        self.write(SYSTEM_SEQUENCE_CONFIG, 0x02)?;
        self.single_ref_calibration(0x00)?;
        self.write(SYSTEM_SEQUENCE_CONFIG, 0xE8)
    }

    fn set_long_range(&mut self) -> Result<(), Error> {
        self.set_signal_rate_limit(LONG_RANGE_SIGNAL_RATE_LIMIT_MCPS)?;
        self.set_vcsel_pulse_period(VcselPeriod::PreRange, LONG_RANGE_PRE_RANGE_VCSEL_PCLKS)?;
        self.set_vcsel_pulse_period(VcselPeriod::FinalRange, LONG_RANGE_FINAL_RANGE_VCSEL_PCLKS)
    }

    fn configure_reference_spads(&mut self) -> Result<(), Error> {
        let (spad_count, is_aperture) = self.spad_info()?;
        let mut spad_map = [0u8; 6];
        self.read_multi(GLOBAL_CONFIG_SPAD_ENABLES_REF_0, &mut spad_map)?;
        self.write_all(&[
            (0xFF, 0x01),
            (DYNAMIC_SPAD_REF_EN_START_OFFSET, 0x00),
            (DYNAMIC_SPAD_NUM_REQUESTED_REF_SPAD, 0x2C),
            (0xFF, 0x00),
            (GLOBAL_CONFIG_REF_EN_START_SELECT, 0xB4),
        ])?;
        select_reference_spads(&mut spad_map, spad_count, is_aperture);
        let mut bytes = [GLOBAL_CONFIG_SPAD_ENABLES_REF_0, 0, 0, 0, 0, 0, 0];
        bytes[1..].copy_from_slice(&spad_map);
        self.write_bytes(&bytes)
    }

    fn spad_info(&mut self) -> Result<(u8, bool), Error> {
        self.write_all(&[(0x80, 0x01), (0xFF, 0x01), (0x00, 0x00), (0xFF, 0x06)])?;
        let value = self.read(0x83)?;
        self.write(0x83, value | 0x04)?;
        self.write_all(&[
            (0xFF, 0x07),
            (0x81, 0x01),
            (0x80, 0x01),
            (0x94, 0x6B),
            (0x83, 0x00),
        ])?;
        self.wait_until(0x83, |value| value != 0x00)?;
        self.write(0x83, 0x01)?;
        let info = self.read(0x92)?;
        self.write_all(&[(0x81, 0x00), (0xFF, 0x06)])?;
        let value = self.read(0x83)?;
        self.write(0x83, value & !0x04)?;
        self.write_all(&[(0xFF, 0x01), (0x00, 0x01), (0xFF, 0x00), (0x80, 0x00)])?;
        Ok((info & 0x7F, info & 0x80 != 0))
    }

    fn single_ref_calibration(&mut self, vhv_init_byte: u8) -> Result<(), Error> {
        self.write(SYSRANGE_START, 0x01 | vhv_init_byte)?;
        self.wait_until(RESULT_INTERRUPT_STATUS, |value| value & 0x07 != 0)?;
        self.write(SYSTEM_INTERRUPT_CLEAR, 0x01)?;
        self.write(SYSRANGE_START, 0x00)
    }

    fn set_signal_rate_limit(&mut self, limit_mcps: f32) -> Result<(), Error> {
        // Q9.7 fixed point.
        self.write16(
            FINAL_RANGE_CONFIG_MIN_COUNT_RATE_RTN_LIMIT,
            (limit_mcps * 128.0) as u16,
        )
    }

    fn sequence_steps(&mut self) -> Result<SequenceSteps, Error> {
        let config = self.read(SYSTEM_SEQUENCE_CONFIG)?;
        Ok(SequenceSteps {
            tcc: config & 0x10 != 0,
            dss: config & 0x08 != 0,
            msrc: config & 0x04 != 0,
            pre_range: config & 0x40 != 0,
            final_range: config & 0x80 != 0,
        })
    }

    fn sequence_timeouts(&mut self, steps: &SequenceSteps) -> Result<SequenceTimeouts, Error> {
        let pre_range_pclks = self.vcsel_pulse_period(VcselPeriod::PreRange)?;
        let msrc_dss_tcc_mclks = u32::from(self.read(MSRC_CONFIG_TIMEOUT_MACROP)?) + 1;
        let pre_range_mclks = decode_timeout(self.read16(PRE_RANGE_CONFIG_TIMEOUT_MACROP_HI)?);
        let final_range_pclks = self.vcsel_pulse_period(VcselPeriod::FinalRange)?;
        let mut final_range_mclks =
            decode_timeout(self.read16(FINAL_RANGE_CONFIG_TIMEOUT_MACROP_HI)?);
        if steps.pre_range {
            final_range_mclks -= pre_range_mclks;
        }
        Ok(SequenceTimeouts {
            pre_range_mclks,
            msrc_dss_tcc_us: mclks_to_us(msrc_dss_tcc_mclks, pre_range_pclks),
            pre_range_us: mclks_to_us(pre_range_mclks, pre_range_pclks),
            final_range_us: mclks_to_us(final_range_mclks, final_range_pclks),
        })
    }

    fn vcsel_pulse_period(&mut self, period: VcselPeriod) -> Result<u8, Error> {
        let register = match period {
            VcselPeriod::PreRange => PRE_RANGE_CONFIG_VCSEL_PERIOD,
            VcselPeriod::FinalRange => FINAL_RANGE_CONFIG_VCSEL_PERIOD,
        };
        Ok((self.read(register)? + 1) << 1)
    }

    fn measurement_timing_budget(&mut self) -> Result<u32, Error> {
        let steps = self.sequence_steps()?;
        let timeouts = self.sequence_timeouts(&steps)?;
        let mut budget = START_OVERHEAD_US + END_OVERHEAD_US + used_budget(&steps, &timeouts);
        if steps.final_range {
            budget += timeouts.final_range_us + FINAL_RANGE_OVERHEAD_US;
        }
        Ok(budget)
    }

    fn set_measurement_timing_budget(&mut self, budget_us: u32) -> Result<(), Error> {
        if budget_us < MIN_TIMING_BUDGET_US {
            return Err(Error::InvalidTimingBudget);
        }
        let steps = self.sequence_steps()?;
        let timeouts = self.sequence_timeouts(&steps)?;
        if !steps.final_range {
            return Ok(());
        }
        let used = START_OVERHEAD_US
            + END_OVERHEAD_US
            + used_budget(&steps, &timeouts)
            + FINAL_RANGE_OVERHEAD_US;
        let final_range_us = budget_us
            .checked_sub(used)
            .ok_or(Error::InvalidTimingBudget)?;
        let final_range_pclks = self.vcsel_pulse_period(VcselPeriod::FinalRange)?;
        let mut final_range_mclks = us_to_mclks(final_range_us, final_range_pclks);
        if steps.pre_range {
            final_range_mclks += timeouts.pre_range_mclks;
        }
        self.write16(
            FINAL_RANGE_CONFIG_TIMEOUT_MACROP_HI,
            encode_timeout(final_range_mclks),
        )?;
        self.timing_budget_us = budget_us;
        Ok(())
    }

    fn set_vcsel_pulse_period(&mut self, period: VcselPeriod, pclks: u8) -> Result<(), Error> {
        let steps = self.sequence_steps()?;
        let timeouts = self.sequence_timeouts(&steps)?;
        let encoded_period = (pclks >> 1) - 1;
        match period {
            VcselPeriod::PreRange => self.set_pre_range_period(pclks, encoded_period, &timeouts)?,
            VcselPeriod::FinalRange => {
                self.set_final_range_period(pclks, encoded_period, &steps, &timeouts)?
            }
        }
        self.set_measurement_timing_budget(self.timing_budget_us)?;
        let sequence_config = self.read(SYSTEM_SEQUENCE_CONFIG)?;
        self.write(SYSTEM_SEQUENCE_CONFIG, 0x02)?;
        self.single_ref_calibration(0x00)?;
        self.write(SYSTEM_SEQUENCE_CONFIG, sequence_config)
    }

    fn set_pre_range_period(
        &mut self,
        pclks: u8,
        encoded_period: u8,
        timeouts: &SequenceTimeouts,
    ) -> Result<(), Error> {
        let valid_phase_high = match pclks {
            12 => 0x18,
            14 => 0x30,
            16 => 0x40,
            18 => 0x50,
            _ => unreachable!("unsupported pre-range VCSEL period"),
        };
        self.write_all(&[
            (PRE_RANGE_CONFIG_VALID_PHASE_HIGH, valid_phase_high),
            (PRE_RANGE_CONFIG_VALID_PHASE_LOW, 0x08),
            (PRE_RANGE_CONFIG_VCSEL_PERIOD, encoded_period),
        ])?;
        let pre_range_mclks = us_to_mclks(timeouts.pre_range_us, pclks);
        self.write16(
            PRE_RANGE_CONFIG_TIMEOUT_MACROP_HI,
            encode_timeout(pre_range_mclks),
        )?;
        let msrc_mclks = us_to_mclks(timeouts.msrc_dss_tcc_us, pclks);
        self.write(
            MSRC_CONFIG_TIMEOUT_MACROP,
            msrc_mclks.clamp(1, 256) as u8 - 1,
        )
    }

    fn set_final_range_period(
        &mut self,
        pclks: u8,
        encoded_period: u8,
        steps: &SequenceSteps,
        timeouts: &SequenceTimeouts,
    ) -> Result<(), Error> {
        let (valid_phase_high, vcsel_width, phasecal_timeout, phasecal_lim) = match pclks {
            8 => (0x10, 0x02, 0x0C, 0x30),
            10 => (0x28, 0x03, 0x09, 0x20),
            12 => (0x38, 0x03, 0x08, 0x20),
            14 => (0x48, 0x03, 0x07, 0x20),
            _ => unreachable!("unsupported final range VCSEL period"),
        };
        self.write_all(&[
            (FINAL_RANGE_CONFIG_VALID_PHASE_HIGH, valid_phase_high),
            (FINAL_RANGE_CONFIG_VALID_PHASE_LOW, 0x08),
            (GLOBAL_CONFIG_VCSEL_WIDTH, vcsel_width),
            (ALGO_PHASECAL_CONFIG_TIMEOUT, phasecal_timeout),
            (0xFF, 0x01),
            (ALGO_PHASECAL_LIM, phasecal_lim),
            (0xFF, 0x00),
            (FINAL_RANGE_CONFIG_VCSEL_PERIOD, encoded_period),
        ])?;
        let mut final_range_mclks = us_to_mclks(timeouts.final_range_us, pclks);
        if steps.pre_range {
            final_range_mclks += timeouts.pre_range_mclks;
        }
        self.write16(
            FINAL_RANGE_CONFIG_TIMEOUT_MACROP_HI,
            encode_timeout(final_range_mclks),
        )
    }

    fn wait_until(&mut self, register: u8, done: impl Fn(u8) -> bool) -> Result<(), Error> {
        let start = Instant::now();
        while !done(self.read(register)?) {
            if start.elapsed() > TIMEOUT {
                return Err(Error::Timeout);
            }
        }
        Ok(())
    }

    fn write_all(&mut self, settings: &[(u8, u8)]) -> Result<(), Error> {
        settings
            .iter()
            .try_for_each(|&(register, value)| self.write(register, value))
    }

    fn read(&mut self, register: u8) -> Result<u8, Error> {
        let mut value = [0];
        self.read_multi(register, &mut value)?;
        Ok(value[0])
    }

    fn read16(&mut self, register: u8) -> Result<u16, Error> {
        let mut value = [0; 2];
        self.read_multi(register, &mut value)?;
        Ok(u16::from_be_bytes(value))
    }

    fn read_multi(&mut self, register: u8, buffer: &mut [u8]) -> Result<(), Error> {
        Ok(self.bus.write_read(self.address, &[register], buffer)?)
    }

    fn write(&mut self, register: u8, value: u8) -> Result<(), Error> {
        self.write_bytes(&[register, value])
    }

    fn write16(&mut self, register: u8, value: u16) -> Result<(), Error> {
        let [high, low] = value.to_be_bytes();
        self.write_bytes(&[register, high, low])
    }

    fn write_bytes(&mut self, bytes: &[u8]) -> Result<(), Error> {
        Ok(self.bus.write(self.address, bytes)?)
    }
}

fn select_reference_spads(spad_map: &mut [u8; 6], spad_count: u8, is_aperture: bool) {
    let first_spad = if is_aperture { 12 } else { 0 };
    let mut enabled = 0;
    for spad in 0..48 {
        let (byte, bit) = (spad / 8, 1 << (spad % 8));
        if spad < first_spad || enabled == spad_count {
            spad_map[byte] &= !bit;
        } else if spad_map[byte] & bit != 0 {
            enabled += 1;
        }
    }
}

fn used_budget(steps: &SequenceSteps, timeouts: &SequenceTimeouts) -> u32 {
    let mut budget = 0;
    if steps.tcc {
        budget += timeouts.msrc_dss_tcc_us + TCC_OVERHEAD_US;
    }
    if steps.dss {
        budget += 2 * (timeouts.msrc_dss_tcc_us + DSS_OVERHEAD_US);
    } else if steps.msrc {
        budget += timeouts.msrc_dss_tcc_us + MSRC_OVERHEAD_US;
    }
    if steps.pre_range {
        budget += timeouts.pre_range_us + PRE_RANGE_OVERHEAD_US;
    }
    budget
}

fn macro_period_ns(vcsel_pclks: u8) -> u32 {
    (2304 * u32::from(vcsel_pclks) * 1655 + 500) / 1000
}

fn mclks_to_us(mclks: u32, vcsel_pclks: u8) -> u32 {
    (mclks * macro_period_ns(vcsel_pclks) + 500) / 1000
}

fn us_to_mclks(us: u32, vcsel_pclks: u8) -> u32 {
    let period_ns = macro_period_ns(vcsel_pclks);
    (us * 1000 + period_ns / 2) / period_ns
}

/// Timeouts are stored as `LSB * 2^MSB + 1` in a 16-bit register.
fn decode_timeout(value: u16) -> u32 {
    (u32::from(value & 0xFF) << (value >> 8)) + 1
}

fn encode_timeout(mclks: u32) -> u16 {
    if mclks == 0 {
        return 0;
    }
    let mut lsb = mclks - 1;
    let mut msb = 0u16;
    while lsb > 0xFF {
        lsb >>= 1;
        msb += 1;
    }
    (msb << 8) | lsb as u16
}
