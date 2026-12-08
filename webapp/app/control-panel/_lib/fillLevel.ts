export const FILL_LEVEL_STEP = 10;
export const MOCK_FILL_LEVEL_URL = "/api/control-panel/fill-level";

export type Direction = 1 | -1;

export function clampFillLevel(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function stepFillLevel(current: number, direction: Direction) {
  return clampFillLevel(current + direction * FILL_LEVEL_STEP);
}

export function parseFillLevelInput(body: unknown): number | null {
  if (typeof body !== "object" || body === null) return null;
  const { fillLevel } = body as Record<string, unknown>;
  if (typeof fillLevel !== "number" || !Number.isFinite(fillLevel)) return null;
  return clampFillLevel(fillLevel);
}
