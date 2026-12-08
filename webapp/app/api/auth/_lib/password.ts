import { createHash, timingSafeEqual } from "node:crypto";

const hash = (value: string) => createHash("sha256").update(value).digest();

// Hashing both sides first gives equal-length buffers, so the comparison time does not reveal the stored length.
export function passwordMatches(input: string, stored: string | null) {
  const equal = timingSafeEqual(hash(input), hash(stored ?? ""));
  return equal && stored !== null && stored !== "";
}

export type LoginInput = { username: string; password: string };

export function validateLoginInput(body: unknown): LoginInput | null {
  if (typeof body !== "object" || body === null) return null;
  const { username, password } = body as Record<string, unknown>;
  if (typeof username !== "string" || typeof password !== "string") return null;

  const trimmed = username.trim();
  if (trimmed.length < 1 || trimmed.length > 100) return null;
  if (password.length < 1 || password.length > 200) return null;
  return { username: trimmed, password };
}
