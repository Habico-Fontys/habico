import "server-only";
import { getPostgresPool } from "@/lib/postgres";
import type { Session } from "./session";

// Checked in the database on every request instead of stored in the session, so revoking takes effect at once.
export async function isBeheerder(sessie: Session | null): Promise<boolean> {
  if (sessie?.kind !== "student") return false;
  const { rows } = await getPostgresPool().query<{ isAdmin: boolean }>(
    `SELECT is_admin AS "isAdmin" FROM student WHERE student_id = $1`,
    [sessie.studentId],
  );
  return rows[0]?.isAdmin === true;
}
