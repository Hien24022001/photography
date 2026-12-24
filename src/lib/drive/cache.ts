import type { drive_v3 } from "@googleapis/drive";

import { redis as defaultRedis } from "@/lib/redis";

import { isTransientDriveError } from "./retry";
import {
  assertDriveId,
  listFolderImages,
  type DriveImage,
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

type Cache = Pick<typeof defaultRedis, "get" | "set">;

type Deps = {
  drive?: drive_v3.Drive;
  redis?: Cache;
};

/**
 * `listFolderImages` behind a short-TTL Redis cache. Redis problems never
 * break a listing: a failed read or write just means going to Drive.
 *
 * If Drive is temporarily failing (after retries), the last good listing is
 * served instead, so a brief outage doesn't break the gallery. Permanent
 * errors (missing key, folder gone or unshared) are never papered over.
 */
export async function listFolderImagesCached(
  folderId: string,
  { drive, redis = defaultRedis }: Deps = {},
): Promise<DriveImage[]> {
  assertDriveId(folderId); // before the id becomes part of a Redis key
  const key = listingKey(folderId);

  try {
    const hit = await redis.get<DriveImage[]>(key);
    if (Array.isArray(hit)) return hit;
  } catch {
    // Treat as a miss.
  }

  let images: DriveImage[];
  try {
    images = await listFolderImages(folderId, drive);
  } catch (e) {
    if (!isTransientDriveError(e)) throw e;
    const stale = await readStale(redis, folderId);
    if (!stale) throw e;
    // Status only, never the error body.
    console.warn(
      `Drive unavailable; serving last known listing for folder ${folderId}.`,
    );
    return stale;
  }

  try {
    await Promise.all([
      redis.set(key, images, { ex: LISTING_TTL_SECONDS }),
      redis.set(staleListingKey(folderId), images, { ex: STALE_TTL_SECONDS }),
    ]);
  } catch {
    // The listing is still good; it just won't be reused.
  }
  return images;
}

async function readStale(redis: Cache, folderId: string) {
  try {
    const stale = await redis.get<DriveImage[]>(staleListingKey(folderId));
    return Array.isArray(stale) ? stale : null;
  } catch {
    return null;
  }
}
