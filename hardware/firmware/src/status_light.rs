use defmt::{info, warn};
use embassy_time::{Duration, Instant, Timer};
use esp_hal::ledc::LowSpeed;
use esp_hal::ledc::channel::{Channel, ChannelIFace};

use crate::fill_level::FillLevelReceiver;

/// The VL6180X fails single readings now and then, which shouldn't make the light flicker.
const OFF_AFTER_FAILING: Duration = Duration::from_secs(5);

/// Duty cycle per colour, in percent.
#[derive(Clone, Copy, Debug, PartialEq, defmt::Format)]
pub struct Rgb {
    pub red: u8,
    pub green: u8,
    pub blue: u8,
}

impl Rgb {
    pub const OFF: Self = Self {
        red: 0,
        green: 0,
        blue: 0,
    };
}

pub trait StatusLight {
    fn show(&mut self, color: Rgb);
}

pub struct RgbLed<'d> {
    red: Channel<'d, LowSpeed>,
    green: Channel<'d, LowSpeed>,
    blue: Channel<'d, LowSpeed>,
}

impl<'d> RgbLed<'d> {
    pub fn new(
        red: Channel<'d, LowSpeed>,
        green: Channel<'d, LowSpeed>,
        blue: Channel<'d, LowSpeed>,
    ) -> Self {
        Self { red, green, blue }
    }
}

impl StatusLight for RgbLed<'_> {
    fn show(&mut self, color: Rgb) {
        let channels = [
            (&self.red, color.red),
            (&self.green, color.green),
            (&self.blue, color.blue),
        ];
        for (channel, duty) in channels {
            if let Err(error) = channel.set_duty(duty) {
                warn!("setting the status light failed: {}", error);
            }
        }
    }
}

/// Green when empty, orange at half full, red when full.
pub fn fill_level_color(percent: u8) -> Rgb {
    let percent = percent.min(100);
    Rgb {
        red: (percent * 2).min(100),
        green: 100 - percent,
        blue: 0,
    }
}

pub async fn show_fill_level(mut light: impl StatusLight, mut fill_levels: FillLevelReceiver) -> ! {
    let mut shown = Rgb::OFF;
    let mut last_reading = Instant::now();
    light.show(shown);
    loop {
        let color = match fill_levels.changed().await {
            Ok(fill) => {
                last_reading = Instant::now();
                // With the lid open the sensor doesn't look into the bin, so keep the last colour.
                if fill.lid_open {
                    continue;
                }
                fill_level_color(fill.tof_percent)
            }
            Err(_) if last_reading.elapsed() < OFF_AFTER_FAILING => continue,
            Err(_) => Rgb::OFF,
        };
        if color != shown {
            info!("status light: {}", color);
            light.show(color);
            shown = color;
        }
    }
}

/// Lights one pin at a time to find out how the LED is wired.
pub async fn cycle_pins(mut light: impl StatusLight) -> ! {
    let steps = [
        (
            "GPIO20 (red)",
            Rgb {
                red: 100,
                ..Rgb::OFF
            },
        ),
        (
            "GPIO21 (green)",
            Rgb {
                green: 100,
                ..Rgb::OFF
            },
        ),
        (
            "GPIO22 (blue)",
            Rgb {
                blue: 100,
                ..Rgb::OFF
            },
        ),
    ];
    loop {
        for (pin, color) in steps {
            info!("status light test: {} on", pin);
            light.show(color);
            Timer::after_secs(2).await;
        }
    }
}

#[cfg(not(feature = "status-light-test"))]
#[embassy_executor::task]
pub async fn status_light_task(light: RgbLed<'static>, fill_levels: FillLevelReceiver) -> ! {
    show_fill_level(light, fill_levels).await
}

#[cfg(feature = "status-light-test")]
#[embassy_executor::task]
pub async fn status_light_task(light: RgbLed<'static>, _fill_levels: FillLevelReceiver) -> ! {
    cycle_pins(light).await
}
