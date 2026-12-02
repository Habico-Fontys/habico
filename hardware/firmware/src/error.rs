use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, defmt::Format, Serialize)]
pub enum SensorError {
    ScaleTimeout,
    TofI2c(u8),
    TofBus,
    TofNotFound,
    TofTimeout,
    TofRange(u8),
}
