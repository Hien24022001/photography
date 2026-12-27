import type { drive_v3 } from "@googleapis/drive";

import { getDriveClient } from "./client";
import { assertDriveId } from "./list";
import { withRetry } from "./retry";

/**
 * A fingerprint of a file's contents. Uploading a new version over a file keeps
 * its id but changes this. Asked fresh every time: a remembered one would miss
 * an upload. Null if Drive gives none.
 */
export async function getFileVersion(
  fileId: string,
  { drive }: { drive?: drive_v3.Drive } = {},
): Promise<string | null> {
  assertDriveId(fileId);
  const client = drive ?? getDriveClient();
  const res = await withRetry(() =>
    client.files.get({ fileId, fields: "md5Checksum" }),
  );
  return res.data.md5Checksum ?? null;
}
