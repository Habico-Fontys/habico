import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "habico_session";
export const SESSION_DURATION_SECONDS = 8 * 60 * 60;
const MIN_SECRET_LENGTH = 32;

export type Session =
  | { kind: "demo" }
  | { kind: "beheerder" }
  | { kind: "student"; studentId: number; firstName: string; lastName: string };

type SessionPayload = Session & { expiresAt: number };

export class SessionConfigError extends Error {
  constructor() {
    super(`SESSION_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters.`);
    this.name = "SessionConfigError";
  }
}

export function getSessionSecret(secret = process.env.SESSION_SECRET) {
  if (!secret || secret.length < MIN_SECRET_LENGTH) throw new SessionConfigError();
  return secret;
}

function sign(data: string, secret: string) {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createSessionToken(session: Session, secret: string, now = Date.now()) {
  const payload: SessionPayload = { ...session, expiresAt: Math.floor(now / 1000) + SESSION_DURATION_SECONDS };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data, secret)}`;
}

export function readSessionToken(
  token: string | undefined,
  secret: string,
  now = Date.now(),
): Session | null {
  const [data, signature, rest] = token?.split(".") ?? [];
  if (!data || !signature || rest !== undefined) return null;

  const expected = Buffer.from(sign(data, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as SessionPayload;
    if (typeof payload.expiresAt !== "number" || payload.expiresAt * 1000 <= now) return null;
    if (payload.kind === "demo") return { kind: "demo" };
    if (payload.kind === "beheerder") return { kind: "beheerder" };
    if (payload.kind === "student" && Number.isSafeInteger(payload.studentId)) {
      const { studentId, firstName, lastName } = payload;
      return { kind: "student", studentId, firstName, lastName };
    }
    return null;
  } catch {
    return null;
  }
}

// Caddy on Educloud serves plain HTTP over the VPN; a Secure cookie would be dropped there.
export function isSecureRequest(request: Request) {
  const protocol = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol;
  return protocol.replace(/:$/, "") === "https";
}
