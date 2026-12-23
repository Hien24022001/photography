"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  RETURN_COOKIE,
  defaultLandingPath,
  isSafeReturnPath,
} from "@/lib/auth/return-to";
import { createSession, deleteSession } from "@/lib/auth/session";
import { LoginSchema, type LoginFormState } from "@/lib/auth/validation";
import { checkRateLimit, tooManyAttemptsMessage } from "@/lib/rate-limit";

// Verified against when the username doesn't exist, so "unknown user" costs
// the same time as "wrong password" and can't be told apart by timing.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password"));

const INVALID = "Incorrect username or password.";

export async function login(
  _state: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const rawUsername = formData.get("username");
  const values = {
    username: typeof rawUsername === "string" ? rawUsername : "",
  };

  // First, before any validation or password hashing, so floods stay cheap.
  const limit = await checkRateLimit("login");
  if (!limit.ok) {
    return { message: tooManyAttemptsMessage(limit.retryAfterSeconds), values };
  }

  const parsed = LoginSchema.safeParse({
    username: rawUsername,
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors, values };
  }

  const { username, password } = parsed.data;
  const [user] = await db
    .select({
      id: users.id,
      role: users.role,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  const valid = await verifyPassword(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );
  if (!user || !valid) {
    // Same message either way: don't reveal which usernames exist.
    return { message: INVALID, values };
  }

  await createSession({ userId: user.id, role: user.role });

  // Back to the private page they were trying to open (set by the proxy),
  // otherwise to their own area: /gallery for clients, /admin for admins.
  // Validated again here: cookies are user-controlled input.
  const cookieStore = await cookies();
  const returnTo = cookieStore.get(RETURN_COOKIE)?.value;
  cookieStore.delete(RETURN_COOKIE);
  redirect(
    isSafeReturnPath(returnTo) ? returnTo : defaultLandingPath(user.role),
  );
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
