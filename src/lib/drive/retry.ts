const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

// Drive reports quota/rate limiting as 403 with one of these reasons.
const RATE_LIMIT_REASONS = new Set([
  "rateLimitExceeded",
  "userRateLimitExceeded",
  "sharingRateLimitExceeded",
  "backendError",
]);

const RETRYABLE_NETWORK = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "ECONNABORTED",
  "EAI_AGAIN",
  "EPIPE",
  "ENOTFOUND",
  "ECONNREFUSED",
]);

type DriveError = {
  code?: number | string;
  status?: number;
  errors?: { reason?: string }[];
  response?: {
    status?: number;
    data?: { error?: { errors?: { reason?: string }[] } };
  };
};

export function driveStatus(e: unknown): number | undefined {
  const err = e as DriveError | null;
  const s = err?.status ?? err?.response?.status ?? err?.code;
  const n = typeof s === "string" ? Number(s) : s;
  return typeof n === "number" && Number.isInteger(n) ? n : undefined;
}

/**
 * Worth retrying, and a reason to fall back to the last good listing: Drive is
 * temporarily unavailable or throttling us. Permanent problems (not found,
 * permission removed, bad request, auth) are not transient.
 */
export function isTransientDriveError(e: unknown): boolean {
  const err = e as DriveError | null;
  if (typeof err?.code === "string" && RETRYABLE_NETWORK.has(err.code)) {
    return true;
  }
  const status = driveStatus(e);
  if (status === undefined) return false;
  if (RETRYABLE_STATUS.has(status)) return true;
  if (status === 403) {
    const reasons = [
      ...(err?.errors ?? []),
      ...(err?.response?.data?.error?.errors ?? []),
    ].map((x) => x.reason);
    return reasons.some((r) => r && RATE_LIMIT_REASONS.has(r));
  }
  return false;
}

export type RetryOptions = {
  /** Total tries including the first. Kept small: this runs inside a web request. */
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
};

/**
 * Run `fn`, retrying transient Drive errors with exponential backoff and
 * jitter (delays of roughly base, 2x base, ...). Other errors fail immediately.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  {
    attempts = 3,
    baseDelayMs = 300,
    maxDelayMs = 2000,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    random = Math.random,
  }: RetryOptions = {},
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= attempts || !isTransientDriveError(e)) throw e;
      const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
      // Full jitter on the upper half, so concurrent requests don't retry in lockstep.
      await sleep(backoff / 2 + (random() * backoff) / 2);
    }
  }
}
