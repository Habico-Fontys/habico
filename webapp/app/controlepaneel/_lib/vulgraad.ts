export const VULGRAAD_STAP = 10;
export const MOCK_VULGRAAD_URL = "/api/controlepaneel/vulgraad";

export type Richting = 1 | -1;

export function begrensVulgraad(waarde: number) {
  return Math.min(100, Math.max(0, Math.round(waarde)));
}

export function stapVulgraad(huidig: number, richting: Richting) {
  return begrensVulgraad(huidig + richting * VULGRAAD_STAP);
}

export function parseVulgraadInvoer(body: unknown): number | null {
  if (typeof body !== "object" || body === null) return null;
  const { vulgraad } = body as Record<string, unknown>;
  if (typeof vulgraad !== "number" || !Number.isFinite(vulgraad)) return null;
  return begrensVulgraad(vulgraad);
}
