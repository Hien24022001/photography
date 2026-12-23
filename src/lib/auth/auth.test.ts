import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "./password";
import { LoginSchema, RegisterSchema } from "./validation";

describe("password hashing", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct horse");
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("salts each hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("rejects malformed stored values", async () => {
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
});

const STRONG = "Str0ng!Passw0rd";

describe("RegisterSchema", () => {
  it("normalizes the username", () => {
    const r = RegisterSchema.parse({
      username: "  Alice_1 ",
      password: STRONG,
    });
    expect(r.username).toBe("alice_1");
  });

  it("rejects bad usernames", () => {
    for (const username of ["a", "bad name", "x".repeat(33)]) {
      expect(
        RegisterSchema.safeParse({ username, password: STRONG }).success,
      ).toBe(false);
    }
  });

  it("accepts a password meeting every rule", () => {
    expect(
      RegisterSchema.safeParse({ username: "alice", password: STRONG }).success,
    ).toBe(true);
  });

  it.each([
    ["too short", "Ab1!xyz"],
    ["no lowercase", "ABCDEFG123!!"],
    ["no uppercase", "abcdefg123!!"],
    ["no number", "Abcdefghij!!"],
    ["no special character", "Abcdefghij12"],
  ])("rejects a password with %s", (_name, password) => {
    expect(
      RegisterSchema.safeParse({ username: "alice", password }).success,
    ).toBe(false);
  });

  it("reports every failing rule at once", () => {
    const r = RegisterSchema.safeParse({ username: "alice", password: "abc" });
    expect(r.success).toBe(false);
    if (!r.success)
      expect(r.error.flatten().fieldErrors.password).toHaveLength(4);
  });

  it("rejects overly long passwords", () => {
    const long = STRONG + "a".repeat(200);
    expect(
      RegisterSchema.safeParse({ username: "alice", password: long }).success,
    ).toBe(false);
  });
});

describe("LoginSchema", () => {
  it("normalizes the username and requires both fields", () => {
    const ok = LoginSchema.parse({ username: " Alice ", password: "x" });
    expect(ok.username).toBe("alice");
    expect(LoginSchema.safeParse({ username: "", password: "x" }).success).toBe(
      false,
    );
    expect(
      LoginSchema.safeParse({ username: "alice", password: "" }).success,
    ).toBe(false);
  });

  it("does not apply password complexity rules at login", () => {
    expect(
      LoginSchema.safeParse({ username: "alice", password: "weak" }).success,
    ).toBe(true);
  });
});
