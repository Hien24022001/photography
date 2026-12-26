import type { drive_v3 } from "@googleapis/drive";

import { redis as defaultRedis } from "@/lib/redis";

import { LINEAGE_TTL_SECONDS, nodeKey } from "./lineage";

/**
 * What serving a resized copy needs to know about a file. Server-side only:
 * the thumbnail link works without signing in, so it must never reach a browser.
 */
export type FileMeta = { mimeType: string; thumbnailLink: string };

export const metaKey = (id: string) => `drive:meta:${id}`;

type Cache = Pick<typeof defaultRedis, "get" | "set">;

/**
 * A folder listing already describes every file in it, so save what the image
 * route would otherwise ask Drive for, one file at a time. Only Drive metadata
 * is saved: who may see a file is still checked on every request.
 */
export async function rememberFiles(
  files: drive_v3.Schema$File[],
  redis: Cache = defaultRedis,
): Promise<void> {
  const ex = LINEAGE_TTL_SECONDS;
  const writes = files.flatMap((f) => {
    if (!f.id || !f.name) return [];
    const out: Promise<unknown>[] = [];
    if (f.parents) {
      const node = { id: f.id, name: f.name, parents: f.parents };
      out.push(redis.set(nodeKey(f.id), node, { ex }));
    }
    if (f.mimeType && f.thumbnailLink) {
      const meta: FileMeta = {
        mimeType: f.mimeType,
        thumbnailLink: f.thumbnailLink,
      };
      out.push(redis.set(metaKey(f.id), meta, { ex }));
    }
    return out;
  });
  try {
    // Sent together: the Redis client batches calls made in the same tick.
    await Promise.all(writes);
  } catch {
    // Only a shortcut: the image route asks Drive instead.
  }
}

export async function recallFile(
  id: string,
  redis: Cache = defaultRedis,
): Promise<FileMeta | null> {
  try {
    const hit = await redis.get<FileMeta>(metaKey(id));
    return hit?.mimeType?.startsWith("image/") && hit.thumbnailLink
      ? hit
      : null;
  } catch {
    return null;
  }
}
