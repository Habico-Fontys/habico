use defmt::{info, warn};
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::watch::Watch;
use embassy_time::{Duration, Ticker, Timer, with_timeout};
use test_load_cell::hx711::Hx711;

use crate::config::MEASURE_INTERVAL;
use crate::error::SensorError;

/// The bridge and its resistors drift while warming up after power-on.
const WARM_UP: Duration = Duration::from_secs(5);
/// One conversion takes 100 ms at RATE=low; allow a generous margin.
const READY_TIMEOUT: Duration = Duration::from_millis(500);
const READY_POLL: Duration = Duration::from_millis(5);
const TARE_SAMPLES: u32 = 20;
const MEASURE_SAMPLES: u32 = 5;

/// Logging and the fill level both read it through anonymous receivers.
pub static WEIGHT: Watch<CriticalSectionRawMutex, Result<f32, SensorError>, 0> = Watch::new();

#[allow(
    async_fn_in_trait,
    reason = "only used on the single-threaded executor"
)]
pub trait WeightSensor {
    async fn tare(&mut self, samples: u32) -> Result<(), SensorError>;
    async fn weight_grams(&mut self) -> Result<f32, SensorError>;
}

pub struct Scale<'d> {
    hx711: Hx711<'d>,
    tare: i32,
    counts_per_gram: f32,
}

impl<'d> Scale<'d> {
    pub fn new(hx711: Hx711<'d>, counts_per_gram: f32) -> Self {
        Self {
            hx711,
            tare: 0,
            counts_per_gram,
        }
    }

    async fn read_raw(&mut self) -> Result<i32, SensorError> {
        with_timeout(READY_TIMEOUT, async {
            while !self.hx711.is_ready() {
                Timer::after(READY_POLL).await;
            }
        })
        .await
        .map_err(|_| SensorError::ScaleTimeout)?;
        self.hx711.read_raw().map_err(|_| SensorError::ScaleTimeout)
    }

    async fn read_average(&mut self, samples: u32) -> Result<i32, SensorError> {
        let mut sum: i64 = 0;
        for _ in 0..samples {
            sum += i64::from(self.read_raw().await?);
        }
        Ok((sum / i64::from(samples)) as i32)
    }
}

impl WeightSensor for Scale<'_> {
    async fn tare(&mut self, samples: u32) -> Result<(), SensorError> {
        // The first conversion after power-up still uses the previous gain setting.
        self.read_raw().await?;
        self.tare = self.read_average(samples).await?;
        Ok(())
    }

    async fn weight_grams(&mut self) -> Result<f32, SensorError> {
        let reading = self.read_average(MEASURE_SAMPLES).await?;
        // The cell is wired so that load lowers the reading.
        Ok((self.tare - reading) as f32 / self.counts_per_gram)
    }
}

pub async fn measure_weight(mut sensor: impl WeightSensor) -> ! {
    info!("scale warming up");
    Timer::after(WARM_UP).await;
    let weights = WEIGHT.sender();
    while let Err(error) = sensor.tare(TARE_SAMPLES).await {
        warn!("tare failed: {}", error);
        weights.send(Err(error));
        Timer::after(MEASURE_INTERVAL).await;
    }
    info!("scale tared");

    let mut ticker = Ticker::every(MEASURE_INTERVAL);
    loop {
        let reading = sensor.weight_grams().await;
        match reading {
            Ok(grams) => info!("weight: {} g", grams),
            Err(error) => warn!("weight reading failed: {}", error),
        }
        weights.send(reading);
        ticker.next().await;
    }
}

#[embassy_executor::task]
pub async fn scale_task(scale: Scale<'static>) -> ! {
    measure_weight(scale).await
}
