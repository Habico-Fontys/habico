export type LaatsteMeting = {
  vulgraad: number | null;
  gewichtGram: number | null;
  dekselOpen: boolean | null;
  leeftijdSeconden: number;
};

export const METING_URL = "/api/bin/measurements";

export function isLaatsteMeting(value: unknown): value is LaatsteMeting {
  if (typeof value !== "object" || value === null) return false;
  const meting = value as Record<string, unknown>;
  return (
    (meting.vulgraad === null ||
      (typeof meting.vulgraad === "number" &&
        meting.vulgraad >= 0 &&
        meting.vulgraad <= 100)) &&
    (meting.gewichtGram === null || typeof meting.gewichtGram === "number") &&
    (meting.dekselOpen === null || typeof meting.dekselOpen === "boolean") &&
    typeof meting.leeftijdSeconden === "number"
  );
}

/** With the lid open the device can't see the fill level, so the last known one stays. */
export function volgendeVulgraad(
  vorige: number | null,
  meting: LaatsteMeting,
) {
  return meting.vulgraad ?? vorige;
}

export function formatLaatstActief(leeftijdSeconden: number | null) {
  if (leeftijdSeconden === null) return "nog geen meting";
  if (leeftijdSeconden < 60) return `${Math.floor(leeftijdSeconden)} s geleden`;
  return `${Math.floor(leeftijdSeconden / 60)} min geleden`;
}

export function formatGewicht(gewichtGram: number | null) {
  if (gewichtGram === null) return "Onbekend";
  return `${(gewichtGram / 1000).toFixed(2)} kg`;
}

export function formatDeksel(dekselOpen: boolean | null) {
  if (dekselOpen === null) return "Onbekend";
  return dekselOpen ? "Open" : "Dicht";
}
