import type { Session } from "./session";

export function isBeheerder(sessie: Session | null): boolean {
  return sessie?.kind === "beheerder";
}
