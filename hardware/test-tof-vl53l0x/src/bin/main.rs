#![no_std]
#![no_main]
#![deny(
    clippy::mem_forget,
    reason = "mem::forget is generally not safe to do with esp_hal types, especially those \
    holding buffers for the duration of a data transfer."
)]
#![deny(clippy::large_stack_frames)]

use defmt::{error, info};
use esp_hal::clock::CpuClock;
use esp_hal::i2c::master::{Config as I2cConfig, I2c};
use esp_hal::main;
use esp_hal::time::{Duration, Instant, Rate};
use panic_rtt_target as _;
use test_tof_vl53l0x::vl53l0x::{DEFAULT_ADDRESS, Vl53l0x};

extern crate alloc;

esp_bootloader_esp_idf::esp_app_desc!();

const MEASURE_INTERVAL: Duration = Duration::from_millis(200);

#[main]
fn main() -> ! {
    rtt_target::rtt_init_defmt!();

    let config = esp_hal::Config::default().with_cpu_clock(CpuClock::max());
    let peripherals = esp_hal::init(config);

    // Strapping pins (avoid): GPIO4, GPIO5, GPIO8, GPIO9, GPIO15.
    // GPIO24–GPIO30 are used by the module's flash and must not be touched.
    let _ = peripherals.GPIO24;
    let _ = peripherals.GPIO25;
    let _ = peripherals.GPIO26;
    let _ = peripherals.GPIO27;
    let _ = peripherals.GPIO28;
    let _ = peripherals.GPIO29;
    let _ = peripherals.GPIO30;

    esp_alloc::heap_allocator!(#[esp_hal::ram(reclaimed)] size: 65536);

    let mut i2c = I2c::new(
        peripherals.I2C0,
        I2cConfig::default().with_frequency(Rate::from_khz(400)),
    )
    .unwrap()
    .with_sda(peripherals.GPIO6)
    .with_scl(peripherals.GPIO7);

    let mut sensor = Vl53l0x::new(&mut i2c, DEFAULT_ADDRESS);

    match sensor.is_alive() {
        Ok(true) => info!("VL53L0X is alive"),
        Ok(false) => error!("VL53L0X not detected"),
        Err(e) => error!("VL53L0X I2C error: {}", e),
    }
    if let Err(e) = sensor.init() {
        error!("VL53L0X init failed: {}", e);
    }

    loop {
        match sensor.measure_range_mm() {
            Ok(range) => info!("Range: {} mm", range),
            Err(e) => error!("Range measurement failed: {}", e),
        }
        let delay_start = Instant::now();
        while delay_start.elapsed() < MEASURE_INTERVAL {}
    }
}
