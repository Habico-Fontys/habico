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

// The database is checked first so the existing admin row (same username and password as the demo)
// gets a student session and with it the admin role. The demo stays as fallback when the database
// is unreachable or has no matching row.
export async function verifyLogin(input: LoginInput): Promise<Session | null> {
  const student = await verifyStudent(input).catch((error: unknown) => {
    console.warn("Student login check failed; trying demo login.", { error: String(error) });
    return null;
  });
  if (student) return student;

  const isDemo = input.username === demoCredentials.username && passwordMatches(input.password, demoCredentials.password);
  return isDemo ? { kind: "demo" } : null;
}

async function verifyStudent({ username, password }: LoginInput): Promise<Session | null> {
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
