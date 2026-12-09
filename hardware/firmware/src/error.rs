use serde::{Serialize, Serializer};
use test_tof_sensor::vl6180x::RangeError;

#[derive(Clone, Copy, Debug, PartialEq, defmt::Format, Serialize)]
pub enum SensorError {
    ScaleTimeout,
    TofI2c(u8),
    TofBus,
    TofNotFound,
    TofTimeout,
    TofRange(#[serde(serialize_with = "serialize_range_code")] RangeError),
}

/// The webapp receives the datasheet code, the log shows the name.
fn serialize_range_code<S: Serializer>(
    error: &RangeError,
    serializer: S,
) -> Result<S::Ok, S::Error> {
    serializer.serialize_u8(error.code())
}
