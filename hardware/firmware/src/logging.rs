use defmt::{info, warn};
use embassy_net::Stack;
use embassy_net::dns::DnsSocket;
use embassy_net::tcp::client::{TcpClient, TcpClientState};
use embassy_time::{Duration, Instant, Ticker, with_timeout};
use heapless::{String, Vec};
use reqwless::client::{HttpClient, TlsConfig, TlsVerify};
use reqwless::headers::ContentType;
use reqwless::request::{Method, RequestBuilder};
use serde::Serialize;

use crate::config::{DEVICE_ID, FIRMWARE_VERSION, LOG_INTERVAL};
use crate::error::SensorError;
use crate::fill_level::{FILL_LEVEL, FillLevel};
use crate::network::WIFI_RSSI;
use crate::vl53l7cx::GRID_SIZE;
use crate::weight::WEIGHT;

const MEASUREMENTS_PATH: &str = "/api/bin/measurements";
const REQUEST_TIMEOUT: Duration = Duration::from_secs(30);
const BODY_SIZE: usize = 1024;
const URL_SIZE: usize = 128;
const AUTHORIZATION_SIZE: usize = 160;
/// A TLS record is up to 16 KiB plus overhead; the server may send records that large.
pub const TLS_READ_BUFFER_SIZE: usize = 16640;
pub const TLS_WRITE_BUFFER_SIZE: usize = 4096;
const TCP_SOCKETS: usize = 1;
const TCP_BUFFER_SIZE: usize = 1024;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Measurement<'a> {
    pub device_id: &'a str,
    pub firmware_version: &'a str,
    pub weight_grams: Option<f32>,
    pub fill_level_percent: Option<u8>,
    pub lid_open: Option<bool>,
    pub distances_mm: Option<[[u16; GRID_SIZE]; GRID_SIZE]>,
    pub wifi_rssi_dbm: i8,
    pub uptime_s: u32,
    pub errors: Vec<SensorError, 2>,
}

#[derive(Debug, defmt::Format)]
pub enum SendError {
    /// Wi-Fi is not connected or DHCP has not given an address yet.
    NoIpAddress,
    /// DNS lookup, TCP connect or TLS handshake with the API failed.
    Connect(reqwless::Error),
    Request(reqwless::Error),
    Timeout,
    Serialize,
    HttpStatus(u16),
    Unauthorized,
}

#[allow(
    async_fn_in_trait,
    reason = "only used on the single-threaded executor"
)]
pub trait MeasurementSink {
    async fn send(&mut self, measurement: &Measurement<'_>) -> Result<(), SendError>;
}

pub struct ApiClient {
    stack: Stack<'static>,
    base_url: &'static str,
    device_token: &'static str,
    seed: u64,
    rx_buffer: [u8; 1024],
    tls_read_buffer: &'static mut [u8; TLS_READ_BUFFER_SIZE],
    tls_write_buffer: &'static mut [u8; TLS_WRITE_BUFFER_SIZE],
    tcp_state: TcpClientState<TCP_SOCKETS, TCP_BUFFER_SIZE, TCP_BUFFER_SIZE>,
}

impl ApiClient {
    pub fn new(
        stack: Stack<'static>,
        base_url: &'static str,
        device_token: &'static str,
        seed: u64,
        tls_read_buffer: &'static mut [u8; TLS_READ_BUFFER_SIZE],
        tls_write_buffer: &'static mut [u8; TLS_WRITE_BUFFER_SIZE],
    ) -> Self {
        Self {
            stack,
            base_url,
            device_token,
            seed,
            rx_buffer: [0; 1024],
            tls_read_buffer,
            tls_write_buffer,
            tcp_state: TcpClientState::new(),
        }
    }

    async fn post(&mut self, body: &[u8]) -> Result<u16, SendError> {
        let url = join::<URL_SIZE>(&[self.base_url, MEASUREMENTS_PATH])?;
        let authorization = join::<AUTHORIZATION_SIZE>(&["Bearer ", self.device_token])?;

        self.seed = self.seed.wrapping_add(1);
        let tls = TlsConfig::new(
            self.seed,
            self.tls_read_buffer,
            self.tls_write_buffer,
            // embedded-tls cannot verify certificates on no_std.
            TlsVerify::None,
        );
        let tcp = TcpClient::new(self.stack, &self.tcp_state);
        let dns = DnsSocket::new(self.stack);
        let mut client = HttpClient::new_with_tls(&tcp, &dns, tls);

        let headers = [("Authorization", authorization.as_str())];
        let mut request = client
            .request(Method::POST, &url)
            .await
            .map_err(SendError::Connect)?
            .content_type(ContentType::ApplicationJson)
            .headers(&headers)
            .body(body);
        let response = request
            .send(&mut self.rx_buffer)
            .await
            .map_err(SendError::Request)?;
        Ok(response.status.0)
    }
}

impl MeasurementSink for ApiClient {
    async fn send(&mut self, measurement: &Measurement<'_>) -> Result<(), SendError> {
        if !self.stack.is_config_up() {
            return Err(SendError::NoIpAddress);
        }
        let mut body = [0u8; BODY_SIZE];
        let length =
            serde_json_core::to_slice(measurement, &mut body).map_err(|_| SendError::Serialize)?;
        let status = with_timeout(REQUEST_TIMEOUT, self.post(&body[..length]))
            .await
            .map_err(|_| SendError::Timeout)??;
        match status {
            200..=299 => Ok(()),
            401 | 403 => Err(SendError::Unauthorized),
            status => Err(SendError::HttpStatus(status)),
        }
    }
}

fn join<const N: usize>(parts: &[&str]) -> Result<String<N>, SendError> {
    let mut joined = String::new();
    for part in parts {
        joined.push_str(part).map_err(|_| SendError::Serialize)?;
    }
    Ok(joined)
}

pub fn collect_measurement(
    weight: Option<Result<f32, SensorError>>,
    fill_level: Option<Result<FillLevel, SensorError>>,
    wifi_rssi_dbm: i8,
) -> Measurement<'static> {
    let mut errors = Vec::new();
    let weight_grams = take_value(weight, &mut errors);
    let fill_level = take_value(fill_level, &mut errors);
    // With the lid open the sensor doesn't look into the bin, so the fill level is unknown.
    let fill_level_percent = fill_level
        .filter(|fill| !fill.lid_open)
        .map(|fill| fill.percent);

    Measurement {
        device_id: DEVICE_ID,
        firmware_version: FIRMWARE_VERSION,
        weight_grams,
        fill_level_percent,
        lid_open: fill_level.map(|fill| fill.lid_open),
        distances_mm: fill_level.map(|fill| fill.distances.zones_mm),
        wifi_rssi_dbm,
        uptime_s: Instant::now().as_secs() as u32,
        errors,
    }
}

fn take_value<T>(
    reading: Option<Result<T, SensorError>>,
    errors: &mut Vec<SensorError, 2>,
) -> Option<T> {
    match reading? {
        Ok(value) => Some(value),
        Err(error) => {
            // Each sensor reports at most one error, so this never overflows.
            let _ = errors.push(error);
            None
        }
    }
}

pub async fn log_measurements(mut sink: impl MeasurementSink) -> ! {
    let mut wifi_rssi_dbm = 0;
    let mut fill_levels = FILL_LEVEL.anon_receiver();
    let mut weights = WEIGHT.anon_receiver();
    let mut ticker = Ticker::every(LOG_INTERVAL);
    loop {
        ticker.next().await;
        wifi_rssi_dbm = WIFI_RSSI.try_take().unwrap_or(wifi_rssi_dbm);
        let measurement = collect_measurement(
            weights.try_changed(),
            fill_levels.try_changed(),
            wifi_rssi_dbm,
        );
        match sink.send(&measurement).await {
            Ok(()) => info!("measurement sent"),
            Err(error) => warn!("sending measurement failed: {}", error),
        }
    }
}

#[embassy_executor::task]
pub async fn logging_task(client: ApiClient) -> ! {
    log_measurements(client).await
}
