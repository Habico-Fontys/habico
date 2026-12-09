use defmt::{info, warn};
use embassy_futures::join::join;
use embassy_futures::select::{Either, select};
use embassy_net::{Runner, Stack};
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::signal::Signal;
use embassy_time::{Duration, Timer};
use esp_radio::wifi::sta::StationConfig;
use esp_radio::wifi::{Config, Interface, WifiController};

use crate::config::{WIFI_PASSWORD, WIFI_SSID};

const RECONNECT_DELAY: Duration = Duration::from_secs(5);
const RSSI_INTERVAL: Duration = Duration::from_secs(10);

pub static WIFI_RSSI: Signal<CriticalSectionRawMutex, i8> = Signal::new();

#[embassy_executor::task]
pub async fn wifi_task(mut controller: WifiController<'static>) -> ! {
    let config = Config::Station(
        StationConfig::default()
            .with_ssid(WIFI_SSID)
            .with_password(WIFI_PASSWORD.into()),
    );
    if let Err(error) = controller.set_config(&config) {
        defmt::panic!("invalid Wi-Fi config: {}", error);
    }

    loop {
        info!("Wi-Fi connecting to {}", WIFI_SSID);
        match controller.connect_async().await {
            Ok(_) => {
                info!("Wi-Fi connected");
                publish_rssi_until_disconnect(&controller).await;
                warn!("Wi-Fi disconnected");
            }
            Err(error) => warn!("Wi-Fi connect failed: {}", error),
        }
        Timer::after(RECONNECT_DELAY).await;
    }
}

async fn publish_rssi_until_disconnect(controller: &WifiController<'static>) {
    loop {
        match select(
            controller.wait_for_disconnect_async(),
            Timer::after(RSSI_INTERVAL),
        )
        .await
        {
            Either::First(_) => return,
            Either::Second(()) => match controller.rssi() {
                Ok(rssi) => {
                    let rssi = rssi.clamp(i8::MIN.into(), i8::MAX.into()) as i8;
                    info!("Wi-Fi RSSI: {} dBm", rssi);
                    WIFI_RSSI.signal(rssi);
                }
                Err(error) => warn!("reading Wi-Fi RSSI failed: {}", error),
            },
        }
    }
}

#[embassy_executor::task]
pub async fn net_task(mut runner: Runner<'static, Interface<'static>>, stack: Stack<'static>) -> ! {
    join(runner.run(), log_ip_config(stack)).await.0
}

async fn log_ip_config(stack: Stack<'static>) -> ! {
    loop {
        stack.wait_config_up().await;
        match stack.config_v4() {
            Some(config) => info!("IP address: {}", config.address),
            None => info!("network up without IPv4 config"),
        }
        stack.wait_config_down().await;
        warn!("IP config lost");
    }
}
