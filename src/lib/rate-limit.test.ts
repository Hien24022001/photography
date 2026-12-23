import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { limit, windows, state } = vi.hoisted(() => ({
  limit: vi.fn(),
  // Recorded at import time (limiters are built when the module loads).
  windows: [] as [number, string][],
  state: { headers: new Headers() },
}));

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static fixedWindow = (tokens: number, window: string) => {
      windows.push([tokens, window]);
      return { tokens, window };
    };
    limit = limit;
  },
}));
vi.mock("next/headers", () => ({ headers: async () => state.headers }));
vi.mock("@/lib/redis", () => ({ redis: {} }));

import {
  checkRateLimit,
  getClientIp,
  tooManyAttemptsMessage,
} from "./rate-limit";

const NOW = new Date("2026-01-01T12:00:00Z").getTime();

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  state.headers = new Headers();
});
afterEach(() => vi.useRealTimers());

describe("getClientIp", () => {
  it("uses the first x-forwarded-for entry", async () => {
    state.headers = new Headers({
      "x-forwarded-for": "203.0.113.7, 10.0.0.1",
    });
    expect(await getClientIp()).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip, then 'unknown'", async () => {
    state.headers = new Headers({ "x-real-ip": "198.51.100.4" });
    expect(await getClientIp()).toBe("198.51.100.4");
    state.headers = new Headers();
    expect(await getClientIp()).toBe("unknown");
  });
});

describe("limiter configuration", () => {
  it("allows 10 logins per 10 minutes and 5 registrations per hour", () => {
    expect(windows).toEqual([
      [10, "10 m"],
      [5, "1 h"],
    ]);
  });
});

describe("checkRateLimit", () => {
  it("allows requests under the limit, keyed by IP", async () => {
    state.headers = new Headers({ "x-forwarded-for": "203.0.113.7" });
    limit.mockResolvedValue({ success: true, reset: NOW + 60_000 });
    expect(await checkRateLimit("login")).toEqual({ ok: true });
    expect(limit).toHaveBeenCalledWith("203.0.113.7");
  });

  it("blocks over the limit and reports the wait in seconds", async () => {
    limit.mockResolvedValue({ success: false, reset: NOW + 90_500 });
    expect(await checkRateLimit("register")).toEqual({
      ok: false,
      retryAfterSeconds: 91,
    });
  });

  it("never reports a wait shorter than one second", async () => {
    limit.mockResolvedValue({ success: false, reset: NOW - 5_000 });
    expect(await checkRateLimit("login")).toEqual({
      ok: false,
      retryAfterSeconds: 1,
    });
  });

  it("fails open when Redis is unavailable", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    limit.mockRejectedValue(new Error("redis down"));
    expect(await checkRateLimit("login")).toEqual({ ok: true });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("tooManyAttemptsMessage", () => {
  it("uses seconds under a minute and rounds minutes up", () => {
    expect(tooManyAttemptsMessage(1)).toBe(
      "Too many attempts. Please try again in 1 second.",
    );
    expect(tooManyAttemptsMessage(45)).toBe(
      "Too many attempts. Please try again in 45 seconds.",
    );
    expect(tooManyAttemptsMessage(60)).toBe(
      "Too many attempts. Please try again in 1 minute.",
    );
    expect(tooManyAttemptsMessage(61)).toBe(
      "Too many attempts. Please try again in 2 minutes.",
    );
  });
});
