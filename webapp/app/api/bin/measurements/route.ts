import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import {
  SESSION_COOKIE,
  getSessionSecret,
  readSessionToken,
} from "@/app/api/auth/_lib/session";
import {
  DatabaseSetupError,
  getConfiguredPropertyId,
  getPostgresPool,
} from "@/lib/postgres";
import { parseMeting } from "./_lib/meting";

export async function POST(request: Request) {
  await connection();

  const fromDevice = isAuthorizedDevice(request);
  if (!fromDevice && !(await isAdminSession())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const meting = parseMeting(await request.json().catch(() => null));
  if (!meting) {
    return Response.json({ error: "Invalid measurement." }, { status: 400 });
  }

  try {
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
    if (!fromDevice) {
      console.info("Mock measurement stored from the control panel.", {
        fillLevelPercent: meting.fillLevelPercent,
      });
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof DatabaseSetupError) {
      return Response.json({ error: error.message }, { status: 503 });
    }

    console.error("Storing bin measurement failed.", error);
    return Response.json(
      { error: "Could not store the measurement." },
      { status: 503 },
    );
  }
}

export async function GET() {
  await connection();

  try {
    const result = await getPostgresPool().query<{
      vulgraad: number | null;
      gewichtGram: number | null;
      dekselOpen: boolean | null;
      leeftijdSeconden: number;
    }>(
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
    const meting = result.rows[0];
    if (!meting) {
      return Response.json({ error: "No measurement yet." }, { status: 404 });
    }
    return Response.json(meting, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof DatabaseSetupError) {
      return Response.json({ error: error.message }, { status: 503 });
    }

    console.error("Loading bin measurement failed.", error);
    return Response.json(
      { error: "Could not load the measurement." },
      { status: 503 },
    );
  }
}

function isAuthorizedDevice(request: Request) {
  const token = process.env.HABICO_DEVICE_TOKEN;
  if (!token) return false;

  const expected = Buffer.from(`Bearer ${token}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  return (
    actual.length === expected.length && timingSafeEqual(actual, expected)
  );
}

// The control panel posts mock measurements with the demo-admin session.
async function isAdminSession() {
  try {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    return readSessionToken(token, getSessionSecret())?.kind === "admin";
  } catch {
    return false;
  }
}

function getConfiguredBinId() {
  const binId = Number(process.env.HABICO_BIN_ID);
  if (!Number.isSafeInteger(binId) || binId < 1) {
    throw new DatabaseSetupError("HABICO_BIN_ID must be a positive integer.");
  }
  return binId;
}
