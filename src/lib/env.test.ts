import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const valid = {
  DATABASE_URL: "postgresql://u:p@localhost/db",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "test-token",
};

describe("env", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("parses valid variables", async () => {
    for (const [k, v] of Object.entries(valid)) vi.stubEnv(k, v);
    const { env } = await import("./env");
    expect(env.DATABASE_URL).toBe(valid.DATABASE_URL);
  });

  it("treats blank optional variables as unset", async () => {
    for (const [k, v] of Object.entries(valid)) vi.stubEnv(k, v);
    vi.stubEnv("IMAGE_URL_SECRET", "");
    vi.stubEnv("RESEND_API_KEY", "");
    const { env } = await import("./env");
    expect(env.IMAGE_URL_SECRET).toBeUndefined();
    expect(env.RESEND_API_KEY).toBeUndefined();
  });

  it("names the bad variable but never leaks its value", async () => {
    for (const [k, v] of Object.entries(valid)) vi.stubEnv(k, v);
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "secret-not-a-url");
    const err = await import("./env").catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toContain("UPSTASH_REDIS_REST_URL");
    expect((err as Error).message).not.toContain("secret-not-a-url");
  });

  describe("SESSION_IDLE_SECONDS", () => {
    beforeEach(() => {
      for (const [k, v] of Object.entries(valid)) vi.stubEnv(k, v);
    });

    it("defaults to 30 minutes when unset", async () => {
      const { env } = await import("./env");
      expect(env.SESSION_IDLE_SECONDS).toBe(1800);
    });

    it("accepts a custom value as a number", async () => {
      vi.stubEnv("SESSION_IDLE_SECONDS", "20");
      const { env } = await import("./env");
      expect(env.SESSION_IDLE_SECONDS).toBe(20);
    });

    it.each(["0", "4", "-1", "1.5", "abc", "99999999"])(
      "rejects %s",
      async (value) => {
        vi.stubEnv("SESSION_IDLE_SECONDS", value);
        const err = await import("./env").catch((e: Error) => e);
        expect(err).toBeInstanceOf(Error);
        expect((err as Error).message).toContain("SESSION_IDLE_SECONDS");
      },
    );
  });
});
