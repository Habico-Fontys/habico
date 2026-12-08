export const FILL_LEVEL_STEP = 10;

export type Direction = 1 | -1;

export function clampFillLevel(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function stepFillLevel(current: number, direction: Direction) {
  return clampFillLevel(current + direction * FILL_LEVEL_STEP);
}
