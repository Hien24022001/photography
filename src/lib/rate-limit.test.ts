import { beforeEach, describe, expect, it, vi } from "vitest";

const { limit, resetUsedTokens, redis, created, state } = vi.hoisted(() => ({
  limit: vi.fn(),
  resetUsedTokens: vi.fn(),
  redis: { ttl: vi.fn(), set: vi.fn() },
  // Constructor options + limiter config, recorded when the module loads.
  created: [] as { opts: Record<string, unknown>; window: [number, string] }[],
  state: { headers: new Headers() },
}));

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static fixedWindow = (tokens: number, window: string) => ({
      tokens,
      window,
    });
    limit = limit;
    resetUsedTokens = resetUsedTokens;
    constructor(opts: { limiter: { tokens: number; window: string } }) {
      created.push({
        opts: opts as unknown as Record<string, unknown>,
        window: [opts.limiter.tokens, opts.limiter.window],
      });
    }
  },
}));
vi.mock("next/headers", () => ({ headers: async () => state.headers }));
vi.mock("@/lib/redis", () => ({ redis }));

import {
  checkRateLimit,
  getClientIp,
  tooManyAttemptsMessage,
} from "./rate-limit";

const IP = "203.0.113.7";

beforeEach(() => {
  vi.clearAllMocks();
  state.headers = new Headers({ "x-forwarded-for": IP });
  redis.ttl.mockResolvedValue(-2); // no lockout
});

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
    expect(created.map((c) => c.window)).toEqual([
      [10, "10 m"],
      [5, "1 h"],
    ]);
  });

  it("disables the in-memory cache so Redis is the source of truth", () => {
    for (const c of created) expect(c.opts.ephemeralCache).toBe(false);
  });
});

describe("checkRateLimit", () => {
  it("allows requests under the limit, keyed by IP", async () => {
    limit.mockResolvedValue({ success: true });
    expect(await checkRateLimit("login")).toEqual({ ok: true });
    expect(limit).toHaveBeenCalledWith(IP);
    expect(redis.set).not.toHaveBeenCalled();
  });

  it("on hitting the limit, locks out for exactly 5 minutes (login)", async () => {
    limit.mockResolvedValue({ success: false });
    expect(await checkRateLimit("login")).toEqual({
      ok: false,
      retryAfterSeconds: 300,
    });
    expect(redis.set).toHaveBeenCalledWith(`rl:lock:login:${IP}`, 1, {
      ex: 300,
      nx: true,
    });
  });

  it("clears the attempt counter when the lockout starts", async () => {
    limit.mockResolvedValue({ success: false });
    await checkRateLimit("login");
    expect(resetUsedTokens).toHaveBeenCalledWith(IP);
  });

  it("uses a stricter 1 hour lockout for register", async () => {
    limit.mockResolvedValue({ success: false });
    expect(await checkRateLimit("register")).toEqual({
      ok: false,
      retryAfterSeconds: 3600,
    });
  });

  it("while locked out, reports the time left without counting or extending", async () => {
    redis.ttl.mockResolvedValue(212);
    expect(await checkRateLimit("login")).toEqual({
      ok: false,
      retryAfterSeconds: 212,
    });
    expect(limit).not.toHaveBeenCalled();
    expect(redis.set).not.toHaveBeenCalled();
  });

  it("keeps lockouts separate per kind", async () => {
    redis.ttl.mockImplementation(async (key: string) =>
      key === `rl:lock:login:${IP}` ? 100 : -2,
    );
    limit.mockResolvedValue({ success: true });
    expect((await checkRateLimit("login")).ok).toBe(false);
    expect((await checkRateLimit("register")).ok).toBe(true);
  });

  it("fails open when Redis is unavailable", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    redis.ttl.mockRejectedValue(new Error("redis down"));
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
    expect(tooManyAttemptsMessage(300)).toBe(
      "Too many attempts. Please try again in 5 minutes.",
    );
    expect(tooManyAttemptsMessage(61)).toBe(
      "Too many attempts. Please try again in 2 minutes.",
    );
  });
});
