import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// vi.mock is hoisted above imports, so the shared mocks must be hoisted too.
const { store, cookieStore, redis } = vi.hoisted(() => {
  const store = new Map<string, string>();
  return {
    store,
    cookieStore: {
      get: vi.fn((name: string) =>
        store.has(name) ? { name, value: store.get(name)! } : undefined,
      ),
      set: vi.fn(
        (name: string, value: string, options?: Record<string, unknown>) => {
          void options; // recorded by the mock; asserted in tests
          store.set(name, value);
        },
      ),
      delete: vi.fn((name: string) => void store.delete(name)),
    },
    redis: { set: vi.fn(), getex: vi.fn(), del: vi.fn() },
  };
});

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/redis", () => ({ redis }));
vi.mock("@/lib/env", () => ({ env: { SESSION_IDLE_SECONDS: 1800 } }));

import {
  SESSION_COOKIE,
  SESSION_IDLE_TTL_SECONDS,
  SESSION_MAX_AGE_SECONDS,
  createSession,
  deleteSession,
  getSession,
} from "./session";

const user = { userId: "u1", role: "client" } as const;
const NOW = new Date("2026-01-01T12:00:00Z").getTime();
const data = { ...user, createdAt: NOW };
const VALID_ID = "A".repeat(43);

beforeEach(() => {
  store.clear();
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => vi.useRealTimers());

describe("createSession", () => {
  it("stores the session in Redis with the idle TTL and sets a hardened cookie", async () => {
    await createSession(user);

    const [key, value, opts] = redis.set.mock.calls[0];
    expect(key).toMatch(/^session:[A-Za-z0-9_-]{43}$/);
    expect(value).toEqual(data); // includes createdAt for the hard cap
    expect(opts).toEqual({ ex: SESSION_IDLE_TTL_SECONDS });

    const [name, id, cookieOpts] = cookieStore.set.mock.calls[0];
    expect(name).toBe(SESSION_COOKIE);
    expect(key).toBe(`session:${id}`);
    expect(cookieOpts).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  });

  it("issues a new ID every time (no session fixation)", async () => {
    await createSession(user);
    await createSession(user);
    expect(cookieStore.set.mock.calls[0][1]).not.toBe(
      cookieStore.set.mock.calls[1][1],
    );
  });
});

describe("getSession", () => {
  it("returns null without a cookie, and never hits Redis", async () => {
    expect(await getSession()).toBeNull();
    expect(redis.getex).not.toHaveBeenCalled();
  });

  it("ignores malformed IDs without hitting Redis", async () => {
    store.set(SESSION_COOKIE, "../../evil");
    expect(await getSession()).toBeNull();
    expect(redis.getex).not.toHaveBeenCalled();
  });

  it("returns null when the session is unknown or idle-expired", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    redis.getex.mockResolvedValue(null);
    expect(await getSession()).toBeNull();
  });

  it("returns the session and resets the idle timer on every read", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    redis.getex.mockResolvedValue(data);
    expect(await getSession()).toEqual(data);
    expect(redis.getex).toHaveBeenCalledWith(`session:${VALID_ID}`, {
      ex: SESSION_IDLE_TTL_SECONDS,
    });
  });

  it("stays valid just inside the hard cap", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    redis.getex.mockResolvedValue(data);
    vi.setSystemTime(NOW + SESSION_MAX_AGE_SECONDS * 1000 - 1);
    expect(await getSession()).toEqual(data);
  });

  it("ends an active session at the hard cap and deletes it", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    redis.getex.mockResolvedValue(data);
    vi.setSystemTime(NOW + SESSION_MAX_AGE_SECONDS * 1000);
    expect(await getSession()).toBeNull();
    expect(redis.del).toHaveBeenCalledWith(`session:${VALID_ID}`);
  });

  it("rejects sessions without a valid createdAt", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    redis.getex.mockResolvedValue(user);
    expect(await getSession()).toBeNull();
    expect(redis.del).toHaveBeenCalledWith(`session:${VALID_ID}`);
  });
});

describe("deleteSession", () => {
  it("removes the Redis record and the cookie", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    await deleteSession();
    expect(redis.del).toHaveBeenCalledWith(`session:${VALID_ID}`);
    expect(cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
  });

  it("still clears the cookie when there is no valid session", async () => {
    await deleteSession();
    expect(redis.del).not.toHaveBeenCalled();
    expect(cookieStore.delete).toHaveBeenCalledWith(SESSION_COOKIE);
  });
});
