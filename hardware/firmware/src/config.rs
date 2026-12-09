use embassy_time::Duration;

pub const MEASURE_INTERVAL: Duration = Duration::from_secs(1);
pub const LOG_INTERVAL: Duration = Duration::from_secs(1);

pub const API_URL: &str = env!("API_URL");
pub const DEVICE_ID: &str = env!("DEVICE_ID");
pub const DEVICE_TOKEN: &str = env!("DEVICE_TOKEN");
pub const WIFI_SSID: &str = env!("WIFI_SSID");
pub const WIFI_PASSWORD: &str = env!("WIFI_PASSWORD");
pub const FIRMWARE_VERSION: &str = env!("CARGO_PKG_VERSION");

/// Distance from the ToF sensor to the bottom of the empty bin.
pub const BIN_DEPTH_MM: u16 = 200;
/// Distance from the ToF sensor at which the bin counts as full.
pub const FULL_DISTANCE_MM: u16 = 20;
/// Weight at which the bin counts as full, whatever the ToF sensor sees.
pub const FULL_WEIGHT_GRAMS: f32 = 500.0;
/// Raw HX711 counts per gram; calibrate by placing a known weight and computing `raw / grams`.
pub const COUNTS_PER_GRAM: f32 = 41.8;
