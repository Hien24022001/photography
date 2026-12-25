import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "./password";
import {
  ChangePasswordSchema,
  EmailSchema,
  LoginSchema,
  PasswordSchema,
} from "./validation";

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

describe("EmailSchema", () => {
  it("normalizes the email", () => {
    expect(EmailSchema.parse("  Alice@Example.com ")).toBe("alice@example.com");
  });

  it("rejects bad emails", () => {
    for (const email of ["a", "bad name@x.com", "alice", "a@b"]) {
      expect(EmailSchema.safeParse(email).success).toBe(false);
    }
  });
});

describe("PasswordSchema", () => {
  it("accepts a password meeting every rule", () => {
    expect(PasswordSchema.safeParse(STRONG).success).toBe(true);
  });

  it.each([
    ["too short", "Ab1!xyz"],
    ["no lowercase", "ABCDEFG123!!"],
    ["no uppercase", "abcdefg123!!"],
    ["no number", "Abcdefghij!!"],
    ["no special character", "Abcdefghij12"],
  ])("rejects a password with %s", (_name, password) => {
    expect(PasswordSchema.safeParse(password).success).toBe(false);
  });

  it("reports every failing rule at once", () => {
    const r = PasswordSchema.safeParse("abc");
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues).toHaveLength(4);
  });

  it("rejects overly long passwords", () => {
    expect(PasswordSchema.safeParse(STRONG + "a".repeat(200)).success).toBe(
      false,
    );
  });
});

describe("ChangePasswordSchema", () => {
  const ok = {
    currentPassword: "Temp0rary!Pass",
    newPassword: STRONG,
    confirmPassword: STRONG,
  };

  it("accepts a valid change", () => {
    expect(ChangePasswordSchema.safeParse(ok).success).toBe(true);
  });

  it("requires the confirmation to match", () => {
    const r = ChangePasswordSchema.safeParse({ ...ok, confirmPassword: "x" });
    expect(r.success).toBe(false);
    if (!r.success)
      expect(r.error.flatten().fieldErrors.confirmPassword).toBeDefined();
  });

  it("requires a different password from the current one", () => {
    const r = ChangePasswordSchema.safeParse({
      currentPassword: STRONG,
      newPassword: STRONG,
      confirmPassword: STRONG,
    });
    expect(r.success).toBe(false);
  });

  it("applies the complexity rules to the new password", () => {
    expect(
      ChangePasswordSchema.safeParse({
        ...ok,
        newPassword: "weak",
        confirmPassword: "weak",
      }).success,
    ).toBe(false);
  });
});

describe("LoginSchema", () => {
  it("normalizes the email and requires both fields", () => {
    const ok = LoginSchema.parse({ email: " Alice ", password: "x" });
    expect(ok.email).toBe("alice");
    expect(LoginSchema.safeParse({ email: "", password: "x" }).success).toBe(
      false,
    );
    expect(
      LoginSchema.safeParse({ email: "alice@example.com", password: "" }).success,
    ).toBe(false);
  });

  it("does not apply password complexity rules at login", () => {
    expect(
      LoginSchema.safeParse({ email: "alice@example.com", password: "weak" }).success,
    ).toBe(true);
  });
});
