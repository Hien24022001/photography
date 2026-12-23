import { Ratelimit } from "@upstash/ratelimit";
import { headers } from "next/headers";

import { redis } from "@/lib/redis";

// Fixed-window limits per client IP. Generous enough for a family sharing a
// connection, tight enough to make password guessing impractical.
//
// Fixed (not sliding) on purpose: the counter really resets to zero at `reset`,
// so the "try again in N minutes" message is true. A sliding window drains
// gradually, so its `reset` is only the end of the current bucket and the real
// wait can be longer. The cost is up to 2x the limit across a window boundary.
const limiters = {
  login: new Ratelimit({
    redis,
    limiter: Ratelimit.fixedWindow(10, "10 m"),
    prefix: "rl:login",
  }),
  register: new Ratelimit({
    redis,
    limiter: Ratelimit.fixedWindow(5, "1 h"),
    prefix: "rl:register",
  }),
};

export type RateLimitKind = keyof typeof limiters;

/**
 * The caller's IP. On Vercel the platform sets x-forwarded-for itself, so the
 * first entry is the real client. Behind any other proxy, make sure it
 * overwrites (not appends to) this header, or clients could spoof it.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || "unknown";
}

export type RateLimitResult =
  { ok: true } | { ok: false; retryAfterSeconds: number };

export async function checkRateLimit(
  kind: RateLimitKind,
): Promise<RateLimitResult> {
  try {
    const { success, reset } = await limiters[kind].limit(await getClientIp());
    if (success) return { ok: true };
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
    };
  } catch (err) {
    // Fail open: a Redis outage shouldn't lock every user out of the forms.
    // (Login still needs Redis for the session, so it fails there instead.)
    console.error(`Rate limiter unavailable for "${kind}":`, err);
    return { ok: true };
  }
}

/** "Too many attempts" message with a human-friendly wait time. */
export function tooManyAttemptsMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / 60);
  const wait =
    retryAfterSeconds < 60
      ? `${retryAfterSeconds} second${retryAfterSeconds === 1 ? "" : "s"}`
      : `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return `Too many attempts. Please try again in ${wait}.`;
}
