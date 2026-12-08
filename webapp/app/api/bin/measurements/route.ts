import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { DatabaseSetupError } from "@/lib/postgres";
import { parseMeting } from "./_lib/meting";
import { fetchLatestMeasurement, saveMeasurement } from "./_lib/storage";

export async function POST(request: Request) {
  await connection();

  if (!isAuthorizedDevice(request)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const meting = parseMeting(await request.json().catch(() => null));
  if (!meting) {
    return Response.json({ error: "Invalid measurement." }, { status: 400 });
  }

  try {
    await saveMeasurement(meting);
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
    const meting = await fetchLatestMeasurement();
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
