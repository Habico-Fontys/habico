use defmt::{info, warn};
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::signal::Signal;
use embassy_time::{Duration, Ticker, Timer, with_timeout};
use test_tof_vl53l7cx::vl53l7cx::{DistanceMatrix, GRID_SIZE, Vl53l7cx};

use crate::config::MEASURE_INTERVAL;
use crate::error::SensorError;

const DATA_READY_TIMEOUT: Duration = Duration::from_secs(2);
const DATA_READY_POLL: Duration = Duration::from_millis(10);
/// Target status 5 is a valid range, 9 is valid but with a large pulse (close or bright target).
const VALID_TARGET_STATUSES: [u8; 2] = [5, 9];
/// With the lid open the sensor faces away from the bin, so few zones see a target within it.
const MIN_VALID_ZONES: usize = GRID_SIZE * GRID_SIZE / 4;
const LID_OPEN_MARGIN_MM: u16 = 100;

pub static FILL_LEVEL: Signal<CriticalSectionRawMutex, Result<FillLevel, SensorError>> =
    Signal::new();

#[derive(Clone, Copy, Debug, defmt::Format)]
pub struct FillLevel {
    pub percent: u8,
    pub lid_open: bool,
    pub distances: DistanceMatrix,
}

#[allow(
    async_fn_in_trait,
    reason = "only used on the single-threaded executor"
)]
pub trait FillLevelSensor {
    async fn read(&mut self) -> Result<FillLevel, SensorError>;
}

pub struct TofFillLevelSensor<'a> {
    tof: Vl53l7cx<'a>,
    bin_depth_mm: u16,
}

impl<'a> TofFillLevelSensor<'a> {
    pub fn new(tof: Vl53l7cx<'a>, bin_depth_mm: u16) -> Self {
        Self { tof, bin_depth_mm }
    }

    /// Blocks the executor for a few seconds while the sensor firmware is uploaded.
    pub fn start(&mut self) -> Result<(), SensorError> {
        if !self.tof.is_alive().map_err(SensorError::TofI2c)? {
            return Err(SensorError::TofNotFound);
        }
        self.tof.init().map_err(SensorError::TofI2c)?;
        self.tof.start_ranging().map_err(SensorError::TofI2c)
    }

    async fn wait_data_ready(&mut self) -> Result<(), SensorError> {
        with_timeout(DATA_READY_TIMEOUT, async {
            while !self.tof.data_ready().map_err(SensorError::TofI2c)? {
                Timer::after(DATA_READY_POLL).await;
            }
            Ok(())
        })
        .await
        .map_err(|_| SensorError::TofTimeout)?
    }
}

impl FillLevelSensor for TofFillLevelSensor<'_> {
    async fn read(&mut self) -> Result<FillLevel, SensorError> {
        self.wait_data_ready().await?;
        let distances = self.tof.read_ranging_data().map_err(SensorError::TofI2c)?;
        Ok(fill_level(distances, self.bin_depth_mm))
    }
}

pub fn fill_level(distances: DistanceMatrix, bin_depth_mm: u16) -> FillLevel {
    let mut valid = [0u16; GRID_SIZE * GRID_SIZE];
    let mut count = 0;
    for (row, statuses) in distances.zones_mm.iter().zip(distances.status.iter()) {
        for (&distance, status) in row.iter().zip(statuses) {
            if VALID_TARGET_STATUSES.contains(status) {
                valid[count] = distance;
                count += 1;
            }
        }
    }

    let valid = &mut valid[..count];
    valid.sort_unstable();
    let median = valid.get(count / 2).copied().unwrap_or(u16::MAX);
    FillLevel {
        percent: fill_percent(median, bin_depth_mm),
        lid_open: count < MIN_VALID_ZONES || median > bin_depth_mm + LID_OPEN_MARGIN_MM,
        distances,
    }
}

fn fill_percent(distance_mm: u16, bin_depth_mm: u16) -> u8 {
    let filled_mm = bin_depth_mm.saturating_sub(distance_mm);
    (u32::from(filled_mm) * 100 / u32::from(bin_depth_mm)) as u8
}

pub async fn measure_fill_level(mut sensor: impl FillLevelSensor) -> ! {
    let mut ticker = Ticker::every(MEASURE_INTERVAL);
    loop {
        FILL_LEVEL.signal(sensor.read().await);
        ticker.next().await;
    }
}

#[embassy_executor::task]
pub async fn fill_level_task(mut sensor: TofFillLevelSensor<'static>) -> ! {
    while let Err(error) = sensor.start() {
        warn!("ToF sensor start failed: {}", error);
        FILL_LEVEL.signal(Err(error));
        Timer::after(MEASURE_INTERVAL).await;
    }
    info!("ToF sensor ranging");
    measure_fill_level(sensor).await
}
