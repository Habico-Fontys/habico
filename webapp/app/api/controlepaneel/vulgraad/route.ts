import { leesHuidigeSessie } from "@/app/api/auth/_lib/huidigeSessie";
import { isBeheerder } from "@/app/api/auth/_lib/beheerder";
import { haalLaatsteMetingOp, slaMetingOp } from "@/app/api/bin/measurements/_lib/opslag";
import { parseVulgraadInvoer } from "@/app/controlepaneel/_lib/vulgraad";
import { DatabaseSetupError } from "@/lib/postgres";

const noStore = { "Cache-Control": "no-store" };

function failure(status: number, error: string) {
  return Response.json({ error }, { status, headers: noStore });
}

// Stored as a regular measurement, so the dashboard shows it until the device posts a newer one.
export async function POST(request: Request) {
  const sessie = await leesHuidigeSessie();
  if (!sessie) return failure(401, "Niet ingelogd.");

  try {
    // Same 404 as the page, so non-admins cannot tell the panel exists.
    if (sessie.kind !== "student" || !(await isBeheerder(sessie))) {
      console.warn("Mock fill level refused: not an admin.", { kind: sessie.kind });
      return failure(404, "Not found.");
    }

    const vulgraad = parseVulgraadInvoer(await request.json().catch(() => null));
    if (vulgraad === null) return failure(400, "Ongeldige vulgraad.");

    const vorige = await haalLaatsteMetingOp();
    await slaMetingOp({
      fillLevelPercent: vulgraad,
      weightGrams: vorige?.gewichtGram ?? null,
      lidOpen: false,
      depthMm: null,
    });
    console.info("Mock fill level stored.", { studentId: sessie.studentId, vulgraad, vorigeVulgraad: vorige?.vulgraad ?? null });
    return Response.json({ vulgraad }, { headers: noStore });
  } catch (error) {
    if (error instanceof DatabaseSetupError) return failure(503, error.message);
    console.error("Storing mock fill level failed.", error);
    return failure(503, "Kon de vulgraad niet opslaan.");
  }
}
