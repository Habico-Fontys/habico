import { NextResponse } from "next/server";
import { DatabaseSetupError } from "@/lib/postgres";
import { verifyLogin } from "../_lib/login";
import { validateLoginInput } from "../_lib/password";
import {
  SESSION_COOKIE,
  SESSION_DURATION_SECONDS,
  createSessionToken,
  getSessionSecret,
  isSecureRequest,
} from "../_lib/session";

const noStore = { "Cache-Control": "no-store" };

function failure(status: number, error: string) {
  return NextResponse.json({ success: false, error }, { status, headers: noStore });
}

export async function POST(request: Request) {
  const input = validateLoginInput(await request.json().catch(() => null));
  if (!input) return failure(400, "Vul je gebruikersnaam en wachtwoord in.");

  let secret: string;
  try {
    secret = getSessionSecret();
  } catch (error) {
    console.error("Login unavailable:", (error as Error).message);
    return failure(503, "Inloggen is nu niet mogelijk. Probeer het later opnieuw.");
  }

  let session;
  try {
    session = await verifyLogin(input);
  } catch (error) {
    // Log only the reason; never the request body, which contains the password.
    const reason = error instanceof DatabaseSetupError ? error.message : (error as { code?: string }).code;
    console.error("Student login failed: database unavailable.", reason ?? "unknown error");
    return failure(503, "Inloggen is nu niet mogelijk. Probeer het later opnieuw.");
  }

  if (!session) return failure(401, "Deze inloggegevens kloppen niet.");

  const response = NextResponse.json({ success: true }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE, createSessionToken(session, secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}
