"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { RegisterSchema, type RegisterFormState } from "@/lib/auth/validation";
import { checkRateLimit, tooManyAttemptsMessage } from "@/lib/rate-limit";

export async function register(
  _state: RegisterFormState,
  formData: FormData,
): Promise<RegisterFormState> {
  const rawUsername = formData.get("username");
  const values = {
    username: typeof rawUsername === "string" ? rawUsername : "",
  };

  // First, before any validation or password hashing, so floods stay cheap.
  const limit = await checkRateLimit("register");
  if (!limit.ok) {
    return {
      formError: tooManyAttemptsMessage(limit.retryAfterSeconds),
      values,
    };
  }

  const parsed = RegisterSchema.safeParse({
    username: rawUsername,
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors, values };
  }

  const { username, password } = parsed.data;
  const passwordHash = await hashPassword(password);

  // Rely on the unique constraint rather than check-then-insert (race-free).
  const inserted = await db
    .insert(users)
    .values({ username, passwordHash })
    .onConflictDoNothing({ target: users.username })
    .returning({ id: users.id });

  if (inserted.length === 0) {
    return {
      errors: { username: ["That username is already taken."] },
      values,
    };
  }

  // Login and sessions arrive in US12353.
  return { success: true, message: "Account created." };
}
