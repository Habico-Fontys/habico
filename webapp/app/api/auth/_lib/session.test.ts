import { describe, expect, it } from "vitest";
import { createSessionToken, getSessionSecret, readSessionToken, SESSION_DURATION_SECONDS } from "./session";
import { passwordMatches, validateLoginInput } from "./password";

const secret = "a".repeat(32);
const student = { kind: "student", studentId: 101, firstName: "Emma", lastName: "Johnson" } as const;

describe("session token", () => {
  it("reads back a valid token", () => {
    expect(readSessionToken(createSessionToken(student, secret), secret)).toEqual(student);
    expect(readSessionToken(createSessionToken({ kind: "demo" }, secret), secret)).toEqual({ kind: "demo" });
    expect(readSessionToken(createSessionToken({ kind: "beheerder" }, secret), secret)).toEqual({ kind: "beheerder" });
  });

  it("rejects a token signed with another secret or with altered content", () => {
    const token = createSessionToken(student, secret);
    expect(readSessionToken(token, "b".repeat(32))).toBeNull();
    const [, signature] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...student, studentId: 102, expiresAt: 9e9 })).toString("base64url");
    expect(readSessionToken(`${forged}.${signature}`, secret)).toBeNull();
  });

  it("rejects expired, missing and malformed tokens", () => {
    const now = Date.now();
    const token = createSessionToken(student, secret, now);
    expect(readSessionToken(token, secret, now + SESSION_DURATION_SECONDS * 1000)).toBeNull();
    expect(readSessionToken(undefined, secret)).toBeNull();
    expect(readSessionToken("abc", secret)).toBeNull();
    expect(readSessionToken(`${token}.extra`, secret)).toBeNull();
  });

  it("requires a secret of at least 32 characters", () => {
    expect(() => getSessionSecret(undefined)).toThrow();
    expect(() => getSessionSecret("short")).toThrow();
    expect(getSessionSecret(secret)).toBe(secret);
  });
});

describe("password", () => {
  it("compares exactly and rejects missing passwords", () => {
    expect(passwordMatches("Demo-Emma101!", "Demo-Emma101!")).toBe(true);
    expect(passwordMatches("demo-emma101!", "Demo-Emma101!")).toBe(false);
    expect(passwordMatches("", null)).toBe(false);
    expect(passwordMatches("", "")).toBe(false);
  });

  it("validates the login input", () => {
    expect(validateLoginInput({ username: " emma ", password: "x" })).toEqual({ username: "emma", password: "x" });
    expect(validateLoginInput({ username: "", password: "x" })).toBeNull();
    expect(validateLoginInput({ username: "emma", password: 1 })).toBeNull();
    expect(validateLoginInput(null)).toBeNull();
  });
});
