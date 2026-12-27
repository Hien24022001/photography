import type { drive_v3 } from "@googleapis/drive";

import { redis as defaultRedis } from "@/lib/redis";

import { rememberFiles } from "./file-meta";
import { isTransientDriveError } from "./retry";
import {
  assertDriveId,
  getFolderSummary,
  listEditedImages,
  listFolderImages,
  type DriveImage,
  type FolderSummary,
} from "./list";

/**
 * How long a folder listing is reused before Drive is asked again. A few
 * minutes keeps repeat views off Drive's rate limits; the trade-off is that a
 * photo the photographer just uploaded can take up to this long to appear.
 */
export const LISTING_TTL_SECONDS = 3 * 60;

/**
 * How long the last good listing is kept as an outage fallback. Much longer
 * than the TTL above: it is only ever served while Drive is failing.
 */
export const STALE_TTL_SECONDS = 24 * 60 * 60;

export const listingKey = (folderId: string) => `drive:list:${folderId}`;
export const staleListingKey = (folderId: string) =>
  `drive:list:stale:${folderId}`;
export const editedKey = (folderId: string) => `drive:edited:${folderId}`;
export const staleEditedKey = (folderId: string) =>
  `drive:edited:stale:${folderId}`;
export const summaryKey = (folderId: string) => `drive:summary:${folderId}`;
export const staleSummaryKey = (folderId: string) =>
  `drive:summary:stale:${folderId}`;

type Cache = Pick<typeof defaultRedis, "get" | "set">;

type Deps = {
  drive?: drive_v3.Drive;
  redis?: Cache;
};

/**
 * `listFolderImages` behind a short-TTL Redis cache. See `cached` for how
 * Redis and Drive failures are handled.
 */
export async function listFolderImagesCached(
  folderId: string,
  { drive, redis = defaultRedis }: Deps = {},
): Promise<DriveImage[]> {
  assertDriveId(folderId); // before the id becomes part of a Redis key
  return cached({
    redis,
    folderId,
    key: listingKey(folderId),
    staleKey: staleListingKey(folderId),
    isValid: (v): v is DriveImage[] => Array.isArray(v),
    load: () =>
      listFolderImages(folderId, drive, (files) => rememberFiles(files, redis)),
  });
}

/**
 * `listEditedImages`, cached the same way: a newly uploaded edit appears within
 * `LISTING_TTL_SECONDS`, with nothing for the photographer to press.
 */
export async function listEditedImagesCached(
  folderId: string,
  { drive, redis = defaultRedis }: Deps = {},
): Promise<DriveImage[]> {
  assertDriveId(folderId);
  return cached({
    redis,
    folderId,
    key: editedKey(folderId),
    staleKey: staleEditedKey(folderId),
    isValid: (v): v is DriveImage[] => Array.isArray(v),
    load: () =>
      listEditedImages(folderId, drive, (files) => rememberFiles(files, redis)),
  });
}

/** `getFolderSummary` (first photo and count), cached the same way. */
export async function getFolderSummaryCached(
  folderId: string,
  { drive, redis = defaultRedis }: Deps = {},
): Promise<FolderSummary> {
  assertDriveId(folderId);
  return cached({
    redis,
    folderId,
    key: summaryKey(folderId),
    staleKey: staleSummaryKey(folderId),
    isValid: (v): v is FolderSummary =>
      typeof (v as FolderSummary | null)?.count === "number",
    load: () => getFolderSummary(folderId, drive),
  });
}

/**
 * Read through the cache. Redis problems never break a listing: a failed read
 * or write just means going to Drive.
 *
 * If Drive is temporarily failing (after retries), the last good answer is
 * served instead, so a brief outage doesn't break the gallery. Permanent
 * errors (missing key, folder gone or unshared) are never papered over.
 */
async function cached<T>({
  redis,
  folderId,
  key,
  staleKey,
  isValid,
  load,
}: {
  redis: Cache;
  folderId: string;
  key: string;
  staleKey: string;
  isValid: (value: unknown) => value is T;
  load: () => Promise<T>;
}): Promise<T> {
  try {
    const hit = await redis.get(key);
    if (isValid(hit)) return hit;
  } catch {
    // Treat as a miss.
  }

  let value: T;
  try {
    value = await load();
  } catch (e) {
    if (!isTransientDriveError(e)) throw e;
    const stale = await readStale(redis, staleKey, isValid);
    if (!stale) throw e;
    // Status only, never the error body.
    console.warn(
      `Drive unavailable; serving last known listing for folder ${folderId}.`,
    );
    return stale;
  }

  try {
    await Promise.all([
      redis.set(key, value, { ex: LISTING_TTL_SECONDS }),
      redis.set(staleKey, value, { ex: STALE_TTL_SECONDS }),
    ]);
  } catch {
    // The answer is still good; it just won't be reused.
  }
  return value;
}

async function readStale<T>(
  redis: Cache,
  staleKey: string,
  isValid: (value: unknown) => value is T,
) {
  try {
    const stale = await redis.get(staleKey);
    return isValid(stale) ? stale : null;
  } catch {
    return null;
  }
}
