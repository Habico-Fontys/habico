import "server-only";
import {
  DatabaseSetupError,
  getConfiguredPropertyId,
  getPostgresPool,
} from "@/lib/postgres";
import type { Meting } from "./meting";

export type OpgeslagenMeting = {
  vulgraad: number | null;
  gewichtGram: number | null;
  dekselOpen: boolean | null;
  leeftijdSeconden: number;
};

export async function slaMetingOp(meting: Meting) {
  await getPostgresPool().query(
    `INSERT INTO measurement
      (lid_status, weight, depth, fullness, measured_at, propertie_id, bin_id)
    VALUES ($1, $2, $3, $4, now(), $5, $6)`,
    [
      meting.lidOpen,
      meting.weightGrams,
      meting.depthMm,
      meting.fillLevelPercent,
      getConfiguredPropertyId(),
      getConfiguredBinId(),
    ],
  );
}

export async function haalLaatsteMetingOp(): Promise<OpgeslagenMeting | null> {
  const result = await getPostgresPool().query<OpgeslagenMeting>(
    `SELECT
      fullness AS vulgraad,
      weight::float8 AS "gewichtGram",
      lid_status AS "dekselOpen",
      EXTRACT(EPOCH FROM now() - measured_at)::float8 AS "leeftijdSeconden"
    FROM measurement
    WHERE propertie_id = $1 AND bin_id = $2 AND measured_at IS NOT NULL
    ORDER BY measured_at DESC
    LIMIT 1`,
    [getConfiguredPropertyId(), getConfiguredBinId()],
  );
  return result.rows[0] ?? null;
}

export function getConfiguredBinId() {
  const binId = Number(process.env.HABICO_BIN_ID);
  if (!Number.isSafeInteger(binId) || binId < 1) {
    throw new DatabaseSetupError("HABICO_BIN_ID must be a positive integer.");
  }
  return binId;
}
