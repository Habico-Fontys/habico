import { describe, expect, it } from "vitest";
import { parseMeting } from "./meting";

describe("parseMeting", () => {
  it("maps a firmware measurement", () => {
    expect(
      parseMeting({
        deviceId: "habico-dev",
        weightGrams: 125.5,
        fillLevelPercent: 40,
        lidOpen: false,
        distancesMm: [
          [250, 240],
          [230, 220],
        ],
        errors: [],
      }),
    ).toEqual({
      weightGrams: 125.5,
      fillLevelPercent: 40,
      lidOpen: false,
      depthMm: 240,
    });
  });

  it("keeps missing readings as null", () => {
    expect(parseMeting({ errors: ["ScaleTimeout"] })).toEqual({
      weightGrams: null,
      fillLevelPercent: null,
      lidOpen: null,
      depthMm: null,
    });
  });

  it("clamps a negative weight to zero", () => {
    expect(parseMeting({ weightGrams: -368.5 })?.weightGrams).toBe(0);
  });

  it("rejects malformed values", () => {
    expect(parseMeting(null)).toBeNull();
    expect(parseMeting({ weightGrams: "10" })).toBeNull();
    expect(parseMeting({ lidOpen: 1 })).toBeNull();
    expect(parseMeting({ distancesMm: [[1.5]] })).toBeNull();
  });
});
