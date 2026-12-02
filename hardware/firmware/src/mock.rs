use test_tof_vl53l7cx::vl53l7cx::{DistanceMatrix, GRID_SIZE};

use crate::error::SensorError;
use crate::fill_level::{
    FillLevel, FillLevelSensor, VALID_RANGE_STATUS, fill_level, measure_fill_level,
    single_zone_fill_level,
};
use crate::weight::{WeightSensor, measure_weight};

const WEIGHT_STEP_GRAMS: f32 = 25.0;
const MAX_WEIGHT_GRAMS: f32 = 2000.0;
const DISTANCE_STEP_MM: u16 = 4;
const MIN_DISTANCE_MM: u16 = 20;

/// Fills the bin step by step and empties it once full.
struct FillingBin {
    distance_mm: u16,
    bin_depth_mm: u16,
}

impl FillingBin {
    fn new(bin_depth_mm: u16) -> Self {
        Self {
            distance_mm: bin_depth_mm,
            bin_depth_mm,
        }
    }

    fn next_distance_mm(&mut self) -> u16 {
        self.distance_mm = match self.distance_mm.saturating_sub(DISTANCE_STEP_MM) {
            distance if distance < MIN_DISTANCE_MM => self.bin_depth_mm,
            distance => distance,
        };
        self.distance_mm
    }
}

pub struct MockScale {
    weight_grams: f32,
}

impl MockScale {
    pub fn new() -> Self {
        Self { weight_grams: 0.0 }
    }
}

impl Default for MockScale {
    fn default() -> Self {
        Self::new()
    }
}

impl WeightSensor for MockScale {
    async fn tare(&mut self, _samples: u32) -> Result<(), SensorError> {
        self.weight_grams = 0.0;
        Ok(())
    }

    async fn weight_grams(&mut self) -> Result<f32, SensorError> {
        self.weight_grams = (self.weight_grams + WEIGHT_STEP_GRAMS) % MAX_WEIGHT_GRAMS;
        Ok(self.weight_grams)
    }
}

pub struct MockVl53l7cx {
    bin: FillingBin,
}

impl MockVl53l7cx {
    pub fn new(bin_depth_mm: u16) -> Self {
        Self {
            bin: FillingBin::new(bin_depth_mm),
        }
    }
}

impl FillLevelSensor for MockVl53l7cx {
    async fn read(&mut self) -> Result<FillLevel, SensorError> {
        let distance_mm = self.bin.next_distance_mm();
        let mut distances = DistanceMatrix {
            zones_mm: [[distance_mm; GRID_SIZE]; GRID_SIZE],
            status: [[VALID_RANGE_STATUS; GRID_SIZE]; GRID_SIZE],
        };
        // A pile of waste is higher in the middle than at the edges.
        for (row, zones) in distances.zones_mm.iter_mut().enumerate() {
            for (column, zone) in zones.iter_mut().enumerate() {
                let edge_distance = row
                    .min(column)
                    .min(GRID_SIZE - 1 - row)
                    .min(GRID_SIZE - 1 - column);
                *zone = zone.saturating_sub(edge_distance as u16 * 10);
            }
        }
        Ok(fill_level(distances, self.bin.bin_depth_mm))
    }
}

pub struct MockVl6180 {
    bin: FillingBin,
}

impl MockVl6180 {
    pub fn new(bin_depth_mm: u16) -> Self {
        Self {
            bin: FillingBin::new(bin_depth_mm),
        }
    }
}

impl FillLevelSensor for MockVl6180 {
    async fn read(&mut self) -> Result<FillLevel, SensorError> {
        let distance_mm = self.bin.next_distance_mm();
        Ok(single_zone_fill_level(distance_mm, self.bin.bin_depth_mm))
    }
}

#[embassy_executor::task]
pub async fn mock_scale_task(scale: MockScale) -> ! {
    measure_weight(scale).await
}

#[embassy_executor::task]
pub async fn mock_vl53l7cx_task(sensor: MockVl53l7cx) -> ! {
    measure_fill_level(sensor).await
}

#[embassy_executor::task]
pub async fn mock_vl6180_task(sensor: MockVl6180) -> ! {
    measure_fill_level(sensor).await
}
