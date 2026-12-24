import type { drive_v3 } from "@googleapis/drive";

import { getDriveClient } from "./client";
import { withRetry } from "./retry";
import { getOrientation, type Orientation } from "./orientation";

export type DriveImage = {
  id: string;
  name: string;
  /** Pixel size from Drive metadata; null if Drive has not computed it. */
  width: number | null;
  height: number | null;
  /** Derived from the dimensions (and EXIF rotation); no manual tagging. */
  orientation: Orientation;
};

// Drive ids are URL-safe base64-ish. Validating keeps untrusted input out of
// the `q` query string (it would otherwise allow query injection).
const DRIVE_ID = /^[A-Za-z0-9_-]{10,100}$/;

export function assertDriveId(id: string): void {
  if (!DRIVE_ID.test(id)) throw new Error("Invalid Drive folder id.");
}

const FIELDS =
  "nextPageToken, files(id, name, imageMediaMetadata(width, height, rotation))";

/**
 * List the images directly inside a Drive folder (not recursive), sorted by
 * name. Follows pagination so large folders are returned whole.
 */
export async function listFolderImages(
  folderId: string,
  drive: drive_v3.Drive = getDriveClient(),
): Promise<DriveImage[]> {
  assertDriveId(folderId);

  const images: DriveImage[] = [];
  let pageToken: string | undefined;

  do {
    const res = await withRetry(() =>
      drive.files.list({
        q: `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`,
        fields: FIELDS,
        orderBy: "name",
        pageSize: 1000,
        pageToken,
      }),
    );

    for (const f of res.data.files ?? []) {
      if (!f.id || !f.name) continue;
      const meta = f.imageMediaMetadata;
      const width = meta?.width ?? null;
      const height = meta?.height ?? null;
      images.push({
        id: f.id,
        name: f.name,
        width,
        height,
        orientation: getOrientation(width, height, meta?.rotation),
      });
    }
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return images;
}
