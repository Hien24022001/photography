import { beforeEach, describe, expect, it, vi } from "vitest";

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
    redis: { set: vi.fn(), get: vi.fn(), del: vi.fn() },
  };
});

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@/lib/redis", () => ({ redis }));

import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  createSession,
  deleteSession,
  getSession,
} from "./session";

const data = { userId: "u1", role: "client" } as const;
const VALID_ID = "A".repeat(43);

beforeEach(() => {
  store.clear();
  vi.clearAllMocks();
});

describe("createSession", () => {
  it("stores the session in Redis with a TTL and sets a hardened cookie", async () => {
    await createSession(data);

    const [key, value, opts] = redis.set.mock.calls[0];
    expect(key).toMatch(/^session:[A-Za-z0-9_-]{43}$/);
    expect(value).toEqual(data);
    expect(opts).toEqual({ ex: SESSION_TTL_SECONDS });

    const [name, id, cookieOpts] = cookieStore.set.mock.calls[0];
    expect(name).toBe(SESSION_COOKIE);
    expect(key).toBe(`session:${id}`);
    expect(cookieOpts).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("issues a new ID every time (no session fixation)", async () => {
    await createSession(data);
    await createSession(data);
    expect(cookieStore.set.mock.calls[0][1]).not.toBe(
      cookieStore.set.mock.calls[1][1],
    );
  });
});

describe("getSession", () => {
  it("returns null without a cookie, and never hits Redis", async () => {
    expect(await getSession()).toBeNull();
    expect(redis.get).not.toHaveBeenCalled();
  });

  it("ignores malformed IDs without hitting Redis", async () => {
    store.set(SESSION_COOKIE, "../../evil");
    expect(await getSession()).toBeNull();
    expect(redis.get).not.toHaveBeenCalled();
  });

  it("returns null when the session is unknown or expired", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    redis.get.mockResolvedValue(null);
    expect(await getSession()).toBeNull();
  });

  it("returns the stored session for a valid cookie", async () => {
    store.set(SESSION_COOKIE, VALID_ID);
    redis.get.mockResolvedValue(data);
    expect(await getSession()).toEqual(data);
    expect(redis.get).toHaveBeenCalledWith(`session:${VALID_ID}`);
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
