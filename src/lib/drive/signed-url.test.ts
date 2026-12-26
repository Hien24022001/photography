import { beforeEach, describe, expect, it, vi } from "vitest";

const mockEnv = vi.hoisted(() => ({
  IMAGE_URL_SECRET: "a-test-secret-that-is-at-least-32-chars" as string | undefined,
}));
vi.mock("@/lib/env", () => ({ env: mockEnv }));

import {
  IMAGE_URL_BUCKET_SECONDS,
  IMAGE_URL_TTL_SECONDS,
  signedImagePath,
  verifyImageSignature,
} from "./signed-url";

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
const USER = "user-1";
const FILE = "1AbCdEfGhIjKlMnOpQrStUv";

function parts(path: string) {
  const url = new URL(path, "http://localhost");
  return {
    exp: url.searchParams.get("exp"),
    sig: url.searchParams.get("sig"),
    size: url.searchParams.get("size"),
  };
}

beforeEach(() => {
  mockEnv.IMAGE_URL_SECRET = "a-test-secret-that-is-at-least-32-chars";
});

describe("signedImagePath", () => {
  it("builds a path with size, expiry and signature", () => {
    const path = signedImagePath(USER, FILE, "thumb", NOW);
    expect(path.startsWith(`/api/images/${FILE}?size=thumb&exp=`)).toBe(true);
    const { exp, sig } = parts(path);
    const left = Number(exp) - NOW / 1000;
    expect(left).toBeGreaterThanOrEqual(IMAGE_URL_TTL_SECONDS - IMAGE_URL_BUCKET_SECONDS);
    expect(left).toBeLessThanOrEqual(IMAGE_URL_TTL_SECONDS);
    expect(Number(exp) % IMAGE_URL_BUCKET_SECONDS).toBe(0);
    expect(sig).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});

describe("stable URLs", () => {
  it("are identical within a window, so browsers can reuse cached images", () => {
    // NOW sits exactly on a boundary, so compare two moments inside a window.
    const a = signedImagePath(USER, FILE, "thumb", NOW + 60_000);
    const b = signedImagePath(USER, FILE, "thumb", NOW + 5 * 60_000);
    expect(b).toBe(a);
  });

  it("change once the window has passed", () => {
    const a = signedImagePath(USER, FILE, "thumb", NOW);
    const c = signedImagePath(USER, FILE, "thumb", NOW + (IMAGE_URL_BUCKET_SECONDS + 1) * 1000);
    expect(c).not.toBe(a);
  });
});

describe("verifyImageSignature", () => {
  const make = (size: "thumb" | "full" = "thumb") =>
    parts(signedImagePath(USER, FILE, size, NOW));

  it("accepts a fresh link for the same user, file and size", () => {
    const { exp, sig } = make();
    expect(verifyImageSignature(USER, FILE, "thumb", exp, sig, NOW + 1000)).toBe(true);
  });

  it("rejects another user's account", () => {
    const { exp, sig } = make();
    expect(verifyImageSignature("user-2", FILE, "thumb", exp, sig, NOW)).toBe(false);
  });

  it("rejects a different file", () => {
    const { exp, sig } = make();
    expect(verifyImageSignature(USER, "1OtherFileIdxxxxxxxxx", "thumb", exp, sig, NOW)).toBe(false);
  });

  it("rejects upgrading a thumb link to full size", () => {
    const { exp, sig } = make("thumb");
    expect(verifyImageSignature(USER, FILE, "full", exp, sig, NOW)).toBe(false);
  });

  it("rejects an expired link", () => {
    const { exp, sig } = make();
    const later = NOW + (IMAGE_URL_TTL_SECONDS + 1) * 1000;
    expect(verifyImageSignature(USER, FILE, "thumb", exp, sig, later)).toBe(false);
  });

  it("rejects a tampered expiry (extending the life)", () => {
    const { exp, sig } = make();
    const extended = String(Number(exp) + 86400);
    expect(verifyImageSignature(USER, FILE, "thumb", extended, sig, NOW)).toBe(false);
  });

  it("rejects an expiry too far in the future even with a valid-looking sig", () => {
    const far = String(NOW / 1000 + IMAGE_URL_TTL_SECONDS * 10);
    expect(verifyImageSignature(USER, FILE, "thumb", far, "x".repeat(43), NOW)).toBe(false);
  });

  it("rejects a tampered or malformed signature", () => {
    const { exp, sig } = make();
    const flipped = sig!.slice(0, -1) + (sig!.endsWith("A") ? "B" : "A");
    expect(verifyImageSignature(USER, FILE, "thumb", exp, flipped, NOW)).toBe(false);
    expect(verifyImageSignature(USER, FILE, "thumb", exp, "short", NOW)).toBe(false);
  });

  it.each([
    [null, null],
    ["", ""],
    ["abc", "x"],
    ["1e9", "x"],
    ["-5", "x"],
  ])("rejects missing or malformed params %j %j", (exp, sig) => {
    expect(verifyImageSignature(USER, FILE, "thumb", exp, sig, NOW)).toBe(false);
  });

  it("rejects links signed with a different secret", () => {
    const { exp, sig } = make();
    mockEnv.IMAGE_URL_SECRET = "a-completely-different-secret-value-123";
    expect(verifyImageSignature(USER, FILE, "thumb", exp, sig, NOW)).toBe(false);
  });
});
