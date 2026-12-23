import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { env } from "@/lib/env";
import { redis } from "@/lib/redis";

export const SESSION_COOKIE = "session";

// Inactivity timeout: the Redis TTL is reset on every session read ("sliding"),
// so a session dies after this long without a request.
// Configurable via SESSION_IDLE_SECONDS (default 30 minutes).
export const SESSION_IDLE_TTL_SECONDS = env.SESSION_IDLE_SECONDS;
// Hard cap from login, no matter how active the user is. Also the cookie's
// lifetime: cookies can't be rewritten while rendering, so Redis enforces idleness.
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionData = {
  userId: string;
  role: "client" | "admin";
  /** Epoch milliseconds when the session was created (for the hard cap). */
  createdAt: number;
};

// 32 random bytes, base64url => 43 chars. Check the shape before touching Redis.
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const redisKey = (id: string) => `session:${id}`;

/** Create a server-side session and set its (opaque, httpOnly) cookie. */
export async function createSession(
  user: Omit<SessionData, "createdAt">,
): Promise<void> {
  // A fresh ID on every login prevents session fixation.
  const id = randomBytes(32).toString("base64url");
  const data: SessionData = { ...user, createdAt: Date.now() };
  await redis.set(redisKey(id), data, { ex: SESSION_IDLE_TTL_SECONDS });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

/**
 * Read the current session from the cookie + Redis, or null.
 * Reading counts as activity: it resets the idle timer (GETEX is atomic, so an
 * already-expired key can't be revived). Returns null once idle or past the cap.
 */
export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const id = cookieStore.get(SESSION_COOKIE)?.value;
  if (!id || !SESSION_ID_PATTERN.test(id)) return null;

  const key = redisKey(id);
  const data = await redis.getex<SessionData>(key, {
    ex: SESSION_IDLE_TTL_SECONDS,
  });
  if (!data) return null;

  const age = Date.now() - data.createdAt;
  // Also rejects sessions with no/invalid createdAt (NaN comparison is false).
  if (!(age >= 0 && age < SESSION_MAX_AGE_SECONDS * 1000)) {
    await redis.del(key);
    return null;
  }
  return data;
}

/** Destroy the session server-side (so a copied cookie stops working) and clear the cookie. */
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  const id = cookieStore.get(SESSION_COOKIE)?.value;
  if (id && SESSION_ID_PATTERN.test(id)) await redis.del(redisKey(id));
  cookieStore.delete(SESSION_COOKIE);
}
