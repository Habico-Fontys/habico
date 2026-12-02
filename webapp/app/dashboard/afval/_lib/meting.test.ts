import { describe, expect, it } from "vitest";
import {
  formatDeksel,
  formatGewicht,
  formatLaatstActief,
  isLaatsteMeting,
  volgendeVulgraad,
} from "./meting";

const meting = {
  vulgraad: 42,
  gewichtGram: 1250,
  dekselOpen: false,
  leeftijdSeconden: 1.2,
};

describe("isLaatsteMeting", () => {
  it("accepts the API response and rejects other values", () => {
    expect(isLaatsteMeting(meting)).toBe(true);
    expect(isLaatsteMeting({ ...meting, vulgraad: null })).toBe(true);
    expect(isLaatsteMeting({ ...meting, vulgraad: 120 })).toBe(false);
    expect(isLaatsteMeting({ ...meting, leeftijdSeconden: null })).toBe(false);
    expect(isLaatsteMeting(null)).toBe(false);
  });
});

describe("volgendeVulgraad", () => {
  it("keeps the last fill level while the lid is open", () => {
    expect(volgendeVulgraad(10, meting)).toBe(42);
    expect(volgendeVulgraad(10, { ...meting, vulgraad: null })).toBe(10);
  });
});

describe("formatting", () => {
  it("formats age, weight and lid", () => {
    expect(formatLaatstActief(null)).toBe("nog geen meting");
    expect(formatLaatstActief(3.7)).toBe("3 s geleden");
    expect(formatLaatstActief(125)).toBe("2 min geleden");
    expect(formatGewicht(1250)).toBe("1.25 kg");
    expect(formatGewicht(null)).toBe("Onbekend");
    expect(formatDeksel(true)).toBe("Open");
  });
});
