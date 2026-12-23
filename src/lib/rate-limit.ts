import { Ratelimit } from "@upstash/ratelimit";
import { headers } from "next/headers";

import { redis } from "@/lib/redis";

// Per client IP. Generous enough for a family sharing a connection, tight
// enough to make password guessing impractical.
//
// Hitting the limit starts a lockout of a fixed length. It counts down from
// that length (5 min, 4 min, ...) and never gets extended by retries, and the
// attempt counter is cleared when it starts so the lockout really ends it.
// (A plain window would show a wait that depends on where in the clock-aligned
// window you happened to land, e.g. 4, 5 or 6 minutes.)
const config = {
  login: { attempts: 10, window: "10 m", lockoutSeconds: 5 * 60 },
  // Stricter: a short lockout here would allow dozens of sign-ups an hour.
  register: { attempts: 5, window: "1 h", lockoutSeconds: 60 * 60 },
} as const;

const limiters = {
  login: createLimiter("login"),
  register: createLimiter("register"),
};

function createLimiter(kind: keyof typeof config) {
  return new Ratelimit({
    redis,
    limiter: Ratelimit.fixedWindow(config[kind].attempts, config[kind].window),
    prefix: `rl:${kind}`,
    // Redis is the only source of truth; no per-instance in-memory blocking.
    ephemeralCache: false,
  });
}

const lockKey = (kind: keyof typeof config, ip: string) =>
  `rl:lock:${kind}:${ip}`;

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
    const ip = await getClientIp();
    const key = lockKey(kind, ip);

    // Already locked out: report the time left. Does not count or extend.
    const remaining = await redis.ttl(key);
    if (remaining > 0) return { ok: false, retryAfterSeconds: remaining };

    const { success } = await limiters[kind].limit(ip);
    if (success) return { ok: true };

    // Limit just hit: start the lockout and clear the counter so the user gets
    // a fresh allowance when it ends instead of being re-blocked immediately.
    const { lockoutSeconds } = config[kind];
    await redis.set(key, 1, { ex: lockoutSeconds, nx: true });
    await limiters[kind].resetUsedTokens(ip);
    return { ok: false, retryAfterSeconds: lockoutSeconds };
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
