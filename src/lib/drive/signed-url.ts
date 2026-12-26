import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";

import type { ImageSize } from "./image";

/**
 * The longest an image link works. Pages create fresh links when they render,
 * so this only needs to outlast a browsing session; a shared link goes stale.
 */
export const IMAGE_URL_TTL_SECONDS = 60 * 60;

/**
 * Expiry times are rounded up to this boundary, so a page reloaded within the
 * same window gets identical URLs and the browser can reuse its cached copies.
 * A link is therefore valid for between TTL minus this and TTL.
 */
export const IMAGE_URL_BUCKET_SECONDS = 15 * 60;

// Allow for small clock differences between server instances.
const MAX_FUTURE_SKEW_SECONDS = 60;

const globalForSecret = globalThis as unknown as { devImageSecret?: string };

function getSecret(): string {
  if (env.IMAGE_URL_SECRET) return env.IMAGE_URL_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("IMAGE_URL_SECRET is not set. See .env.example.");
  }
  // Dev only: links stop working when the server restarts.
  return (globalForSecret.devImageSecret ??= randomBytes(32).toString("base64url"));
}

function sign(userId: string, fileId: string, size: ImageSize, exp: number) {
  return createHmac("sha256", getSecret())
    .update(`${userId}\n${fileId}\n${size}\n${exp}`)
    .digest("base64url");
}

/**
 * Path (with query) for one image, valid for 45-60 minutes and only for this user.
 * The signature covers the user, file, size and expiry, so none can be changed
 * and a copied link is useless to anyone else. It is not a permission by
 * itself: the request is still checked against the session and mappings.
 */
export function signedImagePath(
  userId: string,
  fileId: string,
  size: ImageSize,
  now = Date.now(),
): string {
  const minExp =
    Math.floor(now / 1000) + IMAGE_URL_TTL_SECONDS - IMAGE_URL_BUCKET_SECONDS;
  const exp = Math.ceil(minExp / IMAGE_URL_BUCKET_SECONDS) * IMAGE_URL_BUCKET_SECONDS;
  const sig = sign(userId, fileId, size, exp);
  return `/api/images/${encodeURIComponent(fileId)}?size=${size}&exp=${exp}&sig=${sig}`;
}

/** True only for an unexpired, untampered link made for this user and file. */
export function verifyImageSignature(
  userId: string,
  fileId: string,
  size: ImageSize,
  expParam: string | null,
  sigParam: string | null,
  now = Date.now(),
): boolean {
  if (!expParam || !sigParam || !/^\d{1,12}$/.test(expParam)) return false;
  const exp = Number(expParam);
  const nowSeconds = Math.floor(now / 1000);
  if (exp <= nowSeconds) return false; // expired
  if (exp > nowSeconds + IMAGE_URL_TTL_SECONDS + MAX_FUTURE_SKEW_SECONDS) {
    return false; // can't be one of ours
  }

  const expected = Buffer.from(sign(userId, fileId, size, exp));
  const given = Buffer.from(sigParam);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
