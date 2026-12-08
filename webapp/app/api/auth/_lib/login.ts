import "server-only";
import { demoCredentials } from "@/data/auth";
import { getPostgresPool } from "@/lib/postgres";
import type { Session } from "./session";
import { passwordMatches, type LoginInput } from "./password";

type StudentRow = {
  studentId: number;
  firstName: string | null;
  lastName: string | null;
  password: string | null;
};

// Demo is checked first so it keeps working when the database is unreachable. The demo and the
// seeded admin share the username "admin", so any other password falls through to the database.
export async function verifyLogin({ username, password }: LoginInput): Promise<Session | null> {
  if (username === demoCredentials.username && passwordMatches(password, demoCredentials.password)) {
    return { kind: "demo" };
  }

  const { rows } = await getPostgresPool().query<StudentRow>(
    `SELECT
      student_id AS "studentId",
      first_name AS "firstName",
      last_name AS "lastName",
      password
    FROM student
    WHERE username = $1
    LIMIT 2`,
    [username],
  );

  // username has no UNIQUE constraint; refuse ambiguous matches instead of picking one.
  const student = rows.length === 1 ? rows[0] : null;
  if (!passwordMatches(password, student?.password ?? null) || !student) return null;

  return {
    kind: "student",
    studentId: student.studentId,
    firstName: student.firstName ?? "",
    lastName: student.lastName ?? "",
  };
}
