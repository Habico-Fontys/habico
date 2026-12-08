export type Meting = {
  weightGrams: number | null;
  fillLevelPercent: number | null;
  lidOpen: boolean | null;
  depthMm: number | null;
};

export function parseMeting(body: unknown): Meting | null {
  if (typeof body !== "object" || body === null) return null;
  const { weightGrams, fillLevelPercent, lidOpen, distancesMm } =
    body as Record<string, unknown>;

  if (!isNullableNumber(weightGrams) || !isNullableNumber(fillLevelPercent)) {
    return null;
  }
  if (lidOpen != null && typeof lidOpen !== "boolean") return null;
  const distances = flattenDistances(distancesMm);
  if (distances === undefined) return null;

  return {
    // A load cell that drifts below its tare reads negative, which the database rejects.
    weightGrams: weightGrams == null ? null : Math.max(weightGrams, 0),
    fillLevelPercent: fillLevelPercent ?? null,
    lidOpen: lidOpen ?? null,
    depthMm: distances && median(distances),
  };
}

function isNullableNumber(value: unknown): value is number | null | undefined {
  return value == null || (typeof value === "number" && Number.isFinite(value));
}

function flattenDistances(value: unknown): number[] | null | undefined {
  if (value == null) return null;
  if (!Array.isArray(value) || !value.every(Array.isArray)) return undefined;
  const distances = value.flat();
  if (distances.length === 0 || !distances.every(Number.isInteger)) {
    return undefined;
  }
  return distances;
}

function median(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
