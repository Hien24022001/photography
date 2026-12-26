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
  "nextPageToken, files(id, name, mimeType, parents, thumbnailLink, imageMediaMetadata(width, height, rotation))";

const imagesIn = (folderId: string) =>
  `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`;

/**
 * List the images directly inside a Drive folder (not recursive), sorted by
 * name. Follows pagination so large folders are returned whole.
 */
export async function listFolderImages(
  folderId: string,
  drive: drive_v3.Drive = getDriveClient(),
  /** Receives Drive's raw entries, which hold more than the result exposes. */
  onFiles?: (files: drive_v3.Schema$File[]) => Promise<void>,
): Promise<DriveImage[]> {
  assertDriveId(folderId);

  const images: DriveImage[] = [];
  let pageToken: string | undefined;

  do {
    const res = await withRetry(() =>
      drive.files.list({
        q: imagesIn(folderId),
        fields: FIELDS,
        orderBy: "name",
        pageSize: 1000,
        pageToken,
      }),
    );

    await onFiles?.(res.data.files ?? []);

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

/** What a gallery card needs: how many photos, and which one comes first. */
export type FolderSummary = { count: number; firstId: string | null };

/**
 * Like `listFolderImages`, but asks Drive for ids only, so the answer is much
 * smaller. Drive has no "count" call: every page still has to be read.
 */
export async function getFolderSummary(
  folderId: string,
  drive: drive_v3.Drive = getDriveClient(),
): Promise<FolderSummary> {
  assertDriveId(folderId);

  let count = 0;
  let firstId: string | null = null;
  let pageToken: string | undefined;

  do {
    const res = await withRetry(() =>
      drive.files.list({
        q: imagesIn(folderId),
        fields: "nextPageToken, files(id)",
        orderBy: "name",
        pageSize: 1000,
        pageToken,
      }),
    );
    const files = res.data.files ?? [];
    firstId ??= files[0]?.id ?? null;
    count += files.length;
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return { count, firstId };
}
