use defmt::{info, warn};
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::watch::{Receiver, Watch};
use embassy_time::{Duration, Ticker, Timer, with_timeout};
use test_tof_sensor::vl6180x::{Error as Vl6180Error, Vl6180x};

use crate::config::{FULL_DISTANCE_MM, FULL_WEIGHT_GRAMS, MEASURE_INTERVAL};
use crate::error::SensorError;
use crate::vl53l7cx::{DistanceMatrix, GRID_SIZE, Vl53l7cx};
use crate::weight::WEIGHT;

const DATA_READY_TIMEOUT: Duration = Duration::from_secs(2);
const DATA_READY_POLL: Duration = Duration::from_millis(10);
pub const VALID_RANGE_STATUS: u8 = 5;
/// Status 9 is a valid range with a large pulse (close or bright target).
const VALID_TARGET_STATUSES: [u8; 2] = [VALID_RANGE_STATUS, 9];
/// With the lid open the sensor faces away from the bin, so few zones see a target within it.
const MIN_VALID_ZONES: usize = GRID_SIZE * GRID_SIZE / 4;
const LID_OPEN_MARGIN_MM: u16 = 100;

/// The status light awaits changes; logging polls with an anonymous receiver.
const FILL_LEVEL_RECEIVERS: usize = 1;

pub type FillLevelReading = Result<FillLevel, SensorError>;
pub type FillLevelReceiver =
    Receiver<'static, CriticalSectionRawMutex, FillLevelReading, FILL_LEVEL_RECEIVERS>;

pub static FILL_LEVEL: Watch<CriticalSectionRawMutex, FillLevelReading, FILL_LEVEL_RECEIVERS> =
    Watch::new();

#[derive(Clone, Copy, Debug, defmt::Format)]
pub struct FillLevel {
    /// The higher of the ToF and weight fill levels, sent to the webapp.
    pub percent: u8,
    /// The fill level the ToF sensor sees, shown by the status light.
    pub tof_percent: u8,
    /// Median of the valid zones, `u16::MAX` without any.
    pub distance_mm: u16,
    pub lid_open: bool,
    pub distances: DistanceMatrix,
}

#[allow(
    async_fn_in_trait,
    reason = "only used on the single-threaded executor"
)]
pub trait FillLevelSensor {
    fn start(&mut self) -> Result<(), SensorError> {
        Ok(())
    }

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
    /// Blocks the executor for a few seconds while the sensor firmware is uploaded.
    fn start(&mut self) -> Result<(), SensorError> {
        if !self.tof.is_alive().map_err(SensorError::TofI2c)? {
            return Err(SensorError::TofNotFound);
        }
        self.tof.init().map_err(SensorError::TofI2c)?;
        self.tof.start_ranging().map_err(SensorError::TofI2c)
    }

    async fn read(&mut self) -> Result<FillLevel, SensorError> {
        self.wait_data_ready().await?;
        let distances = self.tof.read_ranging_data().map_err(SensorError::TofI2c)?;
        Ok(fill_level(distances, self.bin_depth_mm))
    }
}

pub struct Vl6180FillLevelSensor<'a> {
    tof: Vl6180x<'a>,
    bin_depth_mm: u16,
}

impl<'a> Vl6180FillLevelSensor<'a> {
    pub fn new(tof: Vl6180x<'a>, bin_depth_mm: u16) -> Self {
        Self { tof, bin_depth_mm }
    }
}

impl FillLevelSensor for Vl6180FillLevelSensor<'_> {
    fn start(&mut self) -> Result<(), SensorError> {
        if !self.tof.is_alive().map_err(vl6180_error)? {
            return Err(SensorError::TofNotFound);
        }
        self.tof.init().map_err(vl6180_error)
    }

    async fn read(&mut self) -> Result<FillLevel, SensorError> {
        let distance_mm = self.tof.measure_range_mm().map_err(vl6180_error)?;
        Ok(single_zone_fill_level(
            distance_mm.into(),
            self.bin_depth_mm,
        ))
    }
}

fn vl6180_error(error: Vl6180Error) -> SensorError {
    match error {
        Vl6180Error::I2c(_) => SensorError::TofBus,
        Vl6180Error::Timeout => SensorError::TofTimeout,
        Vl6180Error::Range(error) => SensorError::TofRange(error),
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
    let percent = fill_percent(median, bin_depth_mm);
    FillLevel {
        percent,
        tof_percent: percent,
        distance_mm: median,
        lid_open: count < MIN_VALID_ZONES || median > bin_depth_mm + LID_OPEN_MARGIN_MM,
        distances,
    }
}

/// Spreads a single-zone distance over every zone, so the reported data has the same
/// shape as a multizone sensor's.
pub fn single_zone_fill_level(distance_mm: u16, bin_depth_mm: u16) -> FillLevel {
    let distances = DistanceMatrix {
        zones_mm: [[distance_mm; GRID_SIZE]; GRID_SIZE],
        status: [[VALID_RANGE_STATUS; GRID_SIZE]; GRID_SIZE],
    };
    fill_level(distances, bin_depth_mm)
}

/// Heavy waste can fill the bin by weight before it fills by volume, so the fuller of the two wins.
fn with_weight(fill: FillLevel, weight_percent: Option<u8>) -> FillLevel {
    FillLevel {
        percent: fill.percent.max(weight_percent.unwrap_or(0)),
        ..fill
    }
}

fn weight_fill_percent(grams: f32, full_grams: f32) -> u8 {
    (grams / full_grams * 100.0).clamp(0.0, 100.0) as u8
}

fn fill_percent(distance_mm: u16, bin_depth_mm: u16) -> u8 {
    let filled_mm = bin_depth_mm.saturating_sub(distance_mm.max(FULL_DISTANCE_MM));
    let fillable_mm = bin_depth_mm - FULL_DISTANCE_MM;
    (u32::from(filled_mm) * 100 / u32::from(fillable_mm)) as u8
}

pub async fn measure_fill_level(mut sensor: impl FillLevelSensor) -> ! {
    let fill_levels = FILL_LEVEL.sender();
    while let Err(error) = sensor.start() {
        warn!("fill level sensor start failed: {}", error);
        fill_levels.send(Err(error));
        Timer::after(MEASURE_INTERVAL).await;
    }
    info!("fill level sensor ranging");

    let mut weights = WEIGHT.anon_receiver();
    let mut ticker = Ticker::every(MEASURE_INTERVAL);
    loop {
        let weight_percent = match weights.try_get() {
            Some(Ok(grams)) => Some(weight_fill_percent(grams, FULL_WEIGHT_GRAMS)),
            _ => None,
        };
        let reading = sensor.read().await.map(|fill| {
            info!(
                "fill level: ToF {}% at {} mm, weight {}%, lid open: {}",
                fill.percent, fill.distance_mm, weight_percent, fill.lid_open
            );
            with_weight(fill, weight_percent)
        });
        if let Err(error) = reading {
            warn!("fill level reading failed: {}", error);
        }
        fill_levels.send(reading);
        ticker.next().await;
    }
}

#[embassy_executor::task]
pub async fn fill_level_task(sensor: TofFillLevelSensor<'static>) -> ! {
    measure_fill_level(sensor).await
}

#[embassy_executor::task]
pub async fn vl6180_fill_level_task(sensor: Vl6180FillLevelSensor<'static>) -> ! {
    measure_fill_level(sensor).await
}
