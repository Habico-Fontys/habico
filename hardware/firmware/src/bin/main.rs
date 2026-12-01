#![no_std]
#![no_main]
#![deny(
    clippy::mem_forget,
    reason = "mem::forget is generally not safe to do with esp_hal types, especially those \
    holding buffers for the duration of a data transfer."
)]
#![deny(clippy::large_stack_frames)]

use embassy_executor::Spawner;
use embassy_net::StackResources;
use esp_hal::Blocking;
use esp_hal::clock::CpuClock;
use esp_hal::gpio::{Input, InputConfig, Level, Output, OutputConfig, Pull};
use esp_hal::i2c::master::{Config as I2cConfig, I2c};
use esp_hal::interrupt::software::SoftwareInterruptControl;
use esp_hal::rng::Rng;
use esp_hal::time::Rate;
use esp_hal::timer::timg::TimerGroup;
use firmware::config::{API_URL, BIN_DEPTH_MM, COUNTS_PER_GRAM, DEVICE_TOKEN};
use firmware::fill_level::{TofFillLevelSensor, fill_level_task};
use firmware::logging::{ApiClient, TLS_READ_BUFFER_SIZE, TLS_WRITE_BUFFER_SIZE, logging_task};
use firmware::network::{net_task, wifi_task};
use firmware::weight::{Scale, scale_task};
use panic_rtt_target as _;
use static_cell::{ConstStaticCell, StaticCell};
use test_load_cell::hx711::{Gain, Hx711};
use test_tof_vl53l7cx::vl53l7cx::{DEFAULT_ADDRESS, Vl53l7cx};

extern crate alloc;

esp_bootloader_esp_idf::esp_app_desc!();

/// DHCP, DNS and the HTTP connection each need a socket.
const NET_SOCKETS: usize = 3;

static NET_RESOURCES: StaticCell<StackResources<NET_SOCKETS>> = StaticCell::new();
static I2C: StaticCell<I2c<'static, Blocking>> = StaticCell::new();
static TLS_READ_BUFFER: ConstStaticCell<[u8; TLS_READ_BUFFER_SIZE]> =
    ConstStaticCell::new([0; TLS_READ_BUFFER_SIZE]);
static TLS_WRITE_BUFFER: ConstStaticCell<[u8; TLS_WRITE_BUFFER_SIZE]> =
    ConstStaticCell::new([0; TLS_WRITE_BUFFER_SIZE]);

#[allow(
    clippy::large_stack_frames,
    reason = "the sensor drivers are moved into their tasks from here"
)]
#[esp_rtos::main]
async fn main(spawner: Spawner) -> ! {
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

    let timg0 = TimerGroup::new(peripherals.TIMG0);
    let sw_interrupt = SoftwareInterruptControl::new(peripherals.SW_INTERRUPT);
    esp_rtos::start(timg0.timer0, sw_interrupt.software_interrupt0);

    let (wifi_controller, interfaces) = esp_radio::wifi::new(peripherals.WIFI, Default::default())
        .expect("Failed to initialize Wi-Fi controller");
    let rng = Rng::new();
    let net_seed = u64::from(rng.random()) << 32 | u64::from(rng.random());
    let tls_seed = u64::from(rng.random()) << 32 | u64::from(rng.random());
    let (stack, runner) = embassy_net::new(
        interfaces.station,
        embassy_net::Config::dhcpv4(Default::default()),
        NET_RESOURCES.init(StackResources::new()),
        net_seed,
    );

    let hx711 = Hx711::new(
        Input::new(
            peripherals.GPIO19,
            InputConfig::default().with_pull(Pull::None),
        ),
        Output::new(peripherals.GPIO18, Level::Low, OutputConfig::default()),
        Gain::ChannelA128,
    );
    let scale = Scale::new(hx711, COUNTS_PER_GRAM);

    let i2c = I2C.init(
        I2c::new(
            peripherals.I2C0,
            I2cConfig::default().with_frequency(Rate::from_khz(400)),
        )
        .expect("Failed to initialize I2C")
        .with_sda(peripherals.GPIO6)
        .with_scl(peripherals.GPIO7),
    );
    let fill_level_sensor =
        TofFillLevelSensor::new(Vl53l7cx::new(i2c, DEFAULT_ADDRESS), BIN_DEPTH_MM);

    let api_client = ApiClient::new(
        stack,
        API_URL,
        DEVICE_TOKEN,
        tls_seed,
        TLS_READ_BUFFER.take(),
        TLS_WRITE_BUFFER.take(),
    );

    spawner.spawn(wifi_task(wifi_controller).expect("wifi_task already spawned"));
    spawner.spawn(net_task(runner).expect("net_task already spawned"));
    spawner.spawn(scale_task(scale).expect("scale_task already spawned"));
    spawner.spawn(fill_level_task(fill_level_sensor).expect("fill_level_task already spawned"));
    spawner.spawn(logging_task(api_client).expect("logging_task already spawned"));

    loop {
        embassy_time::Timer::after_secs(3600).await;
    }
}
