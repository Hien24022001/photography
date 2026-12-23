import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { redis } from "@/lib/redis";

export const SESSION_COOKIE = "session";
// Fixed lifetime for now; sliding inactivity expiry is added in US12354.
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type SessionData = { userId: string; role: "client" | "admin" };

// 32 random bytes, base64url => 43 chars. Check the shape before touching Redis.
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const redisKey = (id: string) => `session:${id}`;

/** Create a server-side session and set its (opaque, httpOnly) cookie. */
export async function createSession(data: SessionData): Promise<void> {
  // A fresh ID on every login prevents session fixation.
  const id = randomBytes(32).toString("base64url");
  await redis.set(redisKey(id), data, { ex: SESSION_TTL_SECONDS });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

/** Read the current session from the cookie + Redis, or null. */
export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const id = cookieStore.get(SESSION_COOKIE)?.value;
  if (!id || !SESSION_ID_PATTERN.test(id)) return null;
  return (await redis.get<SessionData>(redisKey(id))) ?? null;
}

/** Destroy the session server-side (so a copied cookie stops working) and clear the cookie. */
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  const id = cookieStore.get(SESSION_COOKIE)?.value;
  if (id && SESSION_ID_PATTERN.test(id)) await redis.del(redisKey(id));
  cookieStore.delete(SESSION_COOKIE);
}
