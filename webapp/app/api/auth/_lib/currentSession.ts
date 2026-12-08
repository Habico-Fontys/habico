import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, getSessionSecret, readSessionToken, type Session } from "./session";

export async function readCurrentSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    return readSessionToken(token, getSessionSecret());
  } catch {
    return null;
  }
}
