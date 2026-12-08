import { connection } from "next/server";
import { readCurrentSession } from "../_lib/currentSession";

export async function GET() {
  await connection();

  const session = await readCurrentSession();

  if (!session) {
    return Response.json({ error: "Niet ingelogd." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  // Only what the dashboard shows; the student ID stays server-side.
  const body =
    session.kind === "student"
      ? { kind: session.kind, firstName: session.firstName, lastName: session.lastName }
      : { kind: session.kind };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
