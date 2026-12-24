import type { drive_v3 } from "@googleapis/drive";

import { redis as defaultRedis } from "@/lib/redis";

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

export const listingKey = (folderId: string) => `drive:list:${folderId}`;

type Cache = Pick<typeof defaultRedis, "get" | "set">;

type Deps = {
  drive?: drive_v3.Drive;
  redis?: Cache;
};

/**
 * `listFolderImages` behind a short-TTL Redis cache. Redis problems never
 * break a listing: a failed read or write just means going to Drive.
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

  const images = await listFolderImages(folderId, drive);

  try {
    await redis.set(key, images, { ex: LISTING_TTL_SECONDS });
  } catch {
    // The listing is still good; it just won't be reused.
  }
  return images;
}
