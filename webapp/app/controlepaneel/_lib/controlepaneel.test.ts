import { describe, expect, it } from "vitest";
import { pijlRichting, volumeRichting } from "./toetsen";
import { begrensVulgraad, parseVulgraadInvoer, stapVulgraad } from "./vulgraad";

const toets = (key: string, code = "", keyCode = 0) => ({ key, code, keyCode });

describe("vulgraad", () => {
  it("clamps and rounds to a whole percentage", () => {
    expect(begrensVulgraad(-5)).toBe(0);
    expect(begrensVulgraad(130)).toBe(100);
    expect(begrensVulgraad(42.6)).toBe(43);
  });

  it("steps by 10 within 0–100", () => {
    expect(stapVulgraad(40, 1)).toBe(50);
    expect(stapVulgraad(40, -1)).toBe(30);
    expect(stapVulgraad(95, 1)).toBe(100);
    expect(stapVulgraad(5, -1)).toBe(0);
    expect(stapVulgraad(100, 1)).toBe(100);
  });

  it("parses the request body", () => {
    expect(parseVulgraadInvoer({ vulgraad: 70 })).toBe(70);
    expect(parseVulgraadInvoer({ vulgraad: 250 })).toBe(100);
    expect(parseVulgraadInvoer({ vulgraad: "70" })).toBeNull();
    expect(parseVulgraadInvoer({ vulgraad: Number.NaN })).toBeNull();
    expect(parseVulgraadInvoer(null)).toBeNull();
  });
});

describe("toetsen", () => {
  it("maps volume keys by key, code and legacy keyCode", () => {
    expect(volumeRichting(toets("AudioVolumeUp"))).toBe(1);
    expect(volumeRichting(toets("AudioVolumeDown"))).toBe(-1);
    expect(volumeRichting(toets("VolumeUp"))).toBe(1);
    expect(volumeRichting(toets("Unidentified", "AudioVolumeDown"))).toBe(-1);
    expect(volumeRichting(toets("Unidentified", "", 175))).toBe(1);
    expect(volumeRichting(toets("Unidentified", "", 174))).toBe(-1);
    expect(volumeRichting(toets("a", "KeyA", 65))).toBeNull();
  });

  it("maps arrow keys as a fallback", () => {
    expect(pijlRichting(toets("ArrowUp"))).toBe(1);
    expect(pijlRichting(toets("ArrowDown"))).toBe(-1);
    expect(pijlRichting(toets("ArrowLeft"))).toBeNull();
  });
});
