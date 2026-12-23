import { beforeAll, describe, expect, it, vi } from "vitest";

import type * as ClientModule from "./client";

let DriveConfigError: typeof ClientModule.DriveConfigError;
let parseServiceAccountKey: typeof ClientModule.parseServiceAccountKey;

beforeAll(async () => {
  // client.ts imports env, which validates required variables at load time.
  vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost/db");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  ({ DriveConfigError, parseServiceAccountKey } = await import("./client"));
});

const key = {
  client_email: "svc@project.iam.gserviceaccount.com",
  private_key: "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n",
};

describe("parseServiceAccountKey", () => {
  it("accepts a valid key", () => {
    expect(parseServiceAccountKey(JSON.stringify(key)).client_email).toBe(
      key.client_email,
    );
  });

  it("rejects a missing key", () => {
    expect(() => parseServiceAccountKey(undefined)).toThrow(DriveConfigError);
  });

  it("rejects invalid JSON without leaking the content", () => {
    const err = (() => {
      try {
        parseServiceAccountKey("{not-json secret-material");
      } catch (e) {
        return e as Error;
      }
    })();
    expect(err).toBeInstanceOf(DriveConfigError);
    expect(err!.message).not.toContain("secret-material");
  });

  it("rejects a key missing private_key without leaking the email", () => {
    const err = (() => {
      try {
        parseServiceAccountKey(JSON.stringify({ client_email: key.client_email }));
      } catch (e) {
        return e as Error;
      }
    })();
    expect(err).toBeInstanceOf(DriveConfigError);
    expect(err!.message).not.toContain(key.client_email);
  });
});
