import { cookies } from "next/headers";
import { connection } from "next/server";
import { SESSION_COOKIE, getSessionSecret, readSessionToken } from "../_lib/session";

export async function GET() {
  await connection();

  let session = null;
  try {
    session = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value, getSessionSecret());
  } catch {
    session = null;
  }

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
