import type { Session } from "./session";

export function isAdmin(session: Session | null): boolean {
  return session?.kind === "admin";
}
