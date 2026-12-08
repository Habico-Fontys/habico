import { readCurrentSession } from "@/app/api/auth/_lib/currentSession";
import { isAdmin } from "@/app/api/auth/_lib/admin";
import { fetchLatestMeasurement, saveMeasurement } from "@/app/api/bin/measurements/_lib/storage";
import { parseFillLevelInput } from "@/app/control-panel/_lib/fillLevel";
import { DatabaseSetupError } from "@/lib/postgres";

const noStore = { "Cache-Control": "no-store" };

function failure(status: number, error: string) {
  return Response.json({ error }, { status, headers: noStore });
}

// Stored as a regular measurement, so the dashboard shows it until the device posts a newer one.
export async function POST(request: Request) {
  const session = await readCurrentSession();
  if (!session) return failure(401, "Not logged in.");

  // Same 404 as the page, so non-admins cannot tell the panel exists.
  if (!isAdmin(session)) {
    console.warn("Mock fill level refused: not an admin.", { kind: session.kind });
    return failure(404, "Not found.");
  }

  try {

    const fillLevel = parseFillLevelInput(await request.json().catch(() => null));
    if (fillLevel === null) return failure(400, "Invalid fill level.");

    const previous = await fetchLatestMeasurement();
    await saveMeasurement({
      fillLevelPercent: fillLevel,
      weightGrams: previous?.gewichtGram ?? null,
      lidOpen: false,
      depthMm: null,
    });
    console.info("Mock fill level stored.", { fillLevel, previousFillLevel: previous?.vulgraad ?? null });
    return Response.json({ fillLevel }, { headers: noStore });
  } catch (error) {
    if (error instanceof DatabaseSetupError) return failure(503, error.message);
    console.error("Storing mock fill level failed.", error);
    return failure(503, "Could not save the fill level.");
  }
}
