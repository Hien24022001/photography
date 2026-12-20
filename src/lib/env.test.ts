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

  it("names the bad variable but never leaks its value", async () => {
    for (const [k, v] of Object.entries(valid)) vi.stubEnv(k, v);
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "secret-not-a-url");
    const err = await import("./env").catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toContain("UPSTASH_REDIS_REST_URL");
    expect((err as Error).message).not.toContain("secret-not-a-url");
  });
});
