import { describe, expect, it, vi } from "vitest";

import { isTransientDriveError, withRetry } from "./retry";

const rateLimit403 = {
  code: 403,
  errors: [{ reason: "userRateLimitExceeded" }],
};

describe("isTransientDriveError", () => {
  it.each([
    ["429", { code: 429 }],
    ["500", { code: 500 }],
    ["503", { code: 503 }],
    ["status field", { status: 502 }],
    ["response.status", { response: { status: 504 } }],
    ["string code", { code: "503" }],
    ["rate-limit 403", rateLimit403],
    [
      "rate-limit 403 in response body",
      {
        response: {
          status: 403,
          data: { error: { errors: [{ reason: "rateLimitExceeded" }] } },
        },
      },
    ],
    ["connection reset", { code: "ECONNRESET" }],
    ["timeout", { code: "ETIMEDOUT" }],
  ])("treats %s as transient", (_n, e) => {
    expect(isTransientDriveError(e)).toBe(true);
  });

  it.each([
    ["404", { code: 404 }],
    ["400", { code: 400 }],
    ["401", { code: 401 }],
    ["plain 403 (permission)", { code: 403 }],
    ["403 with another reason", { code: 403, errors: [{ reason: "forbidden" }] }],
    ["plain Error", new Error("boom")],
    ["null", null],
    ["unknown string code", { code: "EWHATEVER" }],
  ])("treats %s as permanent", (_n, e) => {
    expect(isTransientDriveError(e)).toBe(false);
  });
});

describe("withRetry", () => {
  const opts = (sleep = vi.fn().mockResolvedValue(undefined)) => ({
    sleep,
    random: () => 1,
  });

  it("returns immediately on success without sleeping", async () => {
    const o = opts();
    const fn = vi.fn().mockResolvedValue("ok");
    expect(await withRetry(fn, o)).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
    expect(o.sleep).not.toHaveBeenCalled();
  });

  it("retries transient errors, then succeeds", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce({ code: 503 })
      .mockRejectedValueOnce(rateLimit403)
      .mockResolvedValue("ok");
    expect(await withRetry(fn, opts())).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("gives up after the attempt limit and throws the last error", async () => {
    const err = { code: 503 };
    const fn = vi.fn().mockRejectedValue(err);
    await expect(withRetry(fn, { ...opts(), attempts: 3 })).rejects.toBe(err);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry permanent errors", async () => {
    const err = { code: 404 };
    const fn = vi.fn().mockRejectedValue(err);
    const o = opts();
    await expect(withRetry(fn, o)).rejects.toBe(err);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(o.sleep).not.toHaveBeenCalled();
  });

  it("backs off exponentially and caps the delay", async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const fn = vi.fn().mockRejectedValue({ code: 503 });
    await expect(
      withRetry(fn, {
        sleep,
        random: () => 1, // top of the jitter range = the full backoff
        attempts: 5,
        baseDelayMs: 300,
        maxDelayMs: 1000,
      }),
    ).rejects.toBeDefined();
    expect(sleep.mock.calls.map((c) => c[0])).toEqual([300, 600, 1000, 1000]);
  });

  it("jitters between half and the full backoff", async () => {
    const low = vi.fn().mockResolvedValue(undefined);
    await withRetry(
      vi.fn().mockRejectedValueOnce({ code: 503 }).mockResolvedValue("ok"),
      { sleep: low, random: () => 0, baseDelayMs: 400 },
    );
    expect(low).toHaveBeenCalledWith(200);
  });
});
