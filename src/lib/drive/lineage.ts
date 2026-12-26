import type { drive_v3 } from "@googleapis/drive";

import { redis as defaultRedis } from "@/lib/redis";

import { getDriveClient } from "./client";
import { assertDriveId } from "./list";
import { driveStatus, isTransientDriveError, withRetry } from "./retry";

/**
 * How long a file's or folder's parent/name is reused. Only this Drive metadata
 * is cached, never an access decision: who may see what is read from the
 * database on every request. Moving a photo out of a folder in Drive can
 * therefore take up to this long to take effect.
 */
export const LINEAGE_TTL_SECONDS = 3 * 60;

export type DriveNode = {
  id: string;
  name: string;
  parents: string[];
};

export const nodeKey = (id: string) => `drive:node:${id}`;

type Cache = Pick<typeof defaultRedis, "get" | "set">;

/**
 * Name and parent folders of a Drive file or folder, or null if it does not
 * exist, is trashed, or is not visible to the service account. Throws on
 * transient Drive failures so callers can tell "no" from "couldn't check".
 */
export async function getDriveNode(
  id: string,
  {
    drive,
    redis = defaultRedis,
  }: { drive?: drive_v3.Drive; redis?: Cache } = {},
): Promise<DriveNode | null> {
  assertDriveId(id);

  try {
    const hit = await redis.get<DriveNode | { missing: true }>(nodeKey(id));
    if (hit && "missing" in hit) return null;
    if (hit && Array.isArray((hit as DriveNode).parents)) return hit as DriveNode;
  } catch {
    // Treat as a miss.
  }

  const client = drive ?? getDriveClient();
  let node: DriveNode | null;
  try {
    const res = await withRetry(() =>
      client.files.get({ fileId: id, fields: "id, name, parents, trashed" }),
    );
    const f = res.data;
    node =
      f.id && f.name && !f.trashed
        ? { id: f.id, name: f.name, parents: f.parents ?? [] }
        : null;
  } catch (e) {
    const status = driveStatus(e);
    if (!isTransientDriveError(e) && (status === 404 || status === 403)) {
      node = null;
    } else {
      throw e;
    }
  }

  try {
    await redis.set(nodeKey(id), node ?? { missing: true }, {
      ex: LINEAGE_TTL_SECONDS,
    });
  } catch {
    // Still correct, just not reused.
  }
  return node;
}
