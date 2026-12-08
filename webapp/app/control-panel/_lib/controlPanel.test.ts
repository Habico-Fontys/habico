import { describe, expect, it } from "vitest";
import { arrowDirection, volumeDirection } from "./keys";
import { clampFillLevel, parseFillLevelInput, stepFillLevel } from "./fillLevel";

const key = (key: string, code = "", keyCode = 0) => ({ key, code, keyCode });

describe("fill level", () => {
  it("clamps and rounds to a whole percentage", () => {
    expect(clampFillLevel(-5)).toBe(0);
    expect(clampFillLevel(130)).toBe(100);
    expect(clampFillLevel(42.6)).toBe(43);
  });

  it("steps by 10 within 0–100", () => {
    expect(stepFillLevel(40, 1)).toBe(50);
    expect(stepFillLevel(40, -1)).toBe(30);
    expect(stepFillLevel(95, 1)).toBe(100);
    expect(stepFillLevel(5, -1)).toBe(0);
    expect(stepFillLevel(100, 1)).toBe(100);
  });

  it("parses the request body", () => {
    expect(parseFillLevelInput({ fillLevel: 70 })).toBe(70);
    expect(parseFillLevelInput({ fillLevel: 250 })).toBe(100);
    expect(parseFillLevelInput({ fillLevel: "70" })).toBeNull();
    expect(parseFillLevelInput({ fillLevel: Number.NaN })).toBeNull();
    expect(parseFillLevelInput(null)).toBeNull();
  });
});

describe("keys", () => {
  it("maps volume keys by key, code and legacy keyCode", () => {
    expect(volumeDirection(key("AudioVolumeUp"))).toBe(1);
    expect(volumeDirection(key("AudioVolumeDown"))).toBe(-1);
    expect(volumeDirection(key("VolumeUp"))).toBe(1);
    expect(volumeDirection(key("Unidentified", "AudioVolumeDown"))).toBe(-1);
    expect(volumeDirection(key("Unidentified", "", 175))).toBe(1);
    expect(volumeDirection(key("Unidentified", "", 174))).toBe(-1);
    expect(volumeDirection(key("a", "KeyA", 65))).toBeNull();
  });

  it("maps arrow keys as a fallback", () => {
    expect(arrowDirection(key("ArrowUp"))).toBe(1);
    expect(arrowDirection(key("ArrowDown"))).toBe(-1);
    expect(arrowDirection(key("ArrowLeft"))).toBeNull();
  });
});
