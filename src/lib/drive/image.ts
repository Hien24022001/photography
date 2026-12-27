import { Readable } from "node:stream";

import type { drive_v3 } from "@googleapis/drive";

import { getDriveClient } from "./client";
import { recallFile } from "./file-meta";
import { assertDriveId } from "./list";
import { driveStatus, isTransientDriveError, withRetry } from "./retry";

export type ImageSize = "thumb" | "cover" | "full";

/** Longest edge, in pixels, of the thumbnails served for the grid. */
export const THUMB_PX = 480;
/** Longest edge of the screen-sized copy: gallery cover and photo viewer. */
export const COVER_PX = 2048;

export type DriveImageStream = {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  contentLength?: string;
  /** The filename in Drive. Only known for the original (size "full"). */
  name?: string;
};

/** The file is missing, trashed, not an image, or not visible to the service account. */
export class ImageNotFoundError extends Error {
  constructor() {
    super("Image not found.");
    this.name = "ImageNotFoundError";
  }
}

// 404, or a 403 that is a real permission problem. A rate-limit 403 is Drive
// being busy, not the file being gone, so it must not look like "not found".
function isNotFound(e: unknown) {
  const status = driveStatus(e);
  return status === 404 || (status === 403 && !isTransientDriveError(e));
}

/**
 * Drive's thumbnailLink ends in `=s220`-style sizing. Request our own size.
 * The link is a short-lived, unauthenticated Google URL: it is fetched on the
 * server and never returned to the browser.
 */
export function sizedThumbnailUrl(thumbnailLink: string, px = THUMB_PX) {
  return thumbnailLink.replace(/=s\d+(-[a-z0-9-]+)?$/i, `=s${px}`);
}

function toWebStream(res: { data: unknown }): ReadableStream<Uint8Array> {
  return Readable.toWeb(res.data as Readable) as ReadableStream<Uint8Array>;
}

/**
 * Open an image from Drive as a byte stream, server-side. Callers must have
 * already authorized the user for this file.
 */
export async function openImage(
  fileId: string,
  size: ImageSize,
  drive: drive_v3.Drive = getDriveClient(),
  fetchImpl: typeof fetch = fetch,
): Promise<DriveImageStream> {
  try {
    assertDriveId(fileId);
  } catch {
    throw new ImageNotFoundError();
  }

  const openCopy = async (link: string): Promise<DriveImageStream | null> => {
    const px = size === "cover" ? COVER_PX : THUMB_PX;
    const res = await fetchImpl(sizedThumbnailUrl(link, px));
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !res.body || !type.startsWith("image/")) return null;
    return {
      body: res.body,
      contentType: type,
      contentLength: res.headers.get("content-length") ?? undefined,
    };
  };

  // Usually saved by the folder listing, which spares asking Drive about this
  // file. If the saved link no longer works, carry on and ask.
  if (size !== "full") {
    const saved = await recallFile(fileId);
    const copy = saved && (await openCopy(saved.thumbnailLink));
    if (copy) return copy;
  }

  let meta: drive_v3.Schema$File;
  try {
    const res = await withRetry(() =>
      drive.files.get({
        fileId,
        fields: "name, mimeType, trashed, thumbnailLink",
      }),
    );
    meta = res.data;
  } catch (e) {
    if (isNotFound(e)) throw new ImageNotFoundError();
    throw e;
  }

  // Only ever serve images: this route must not become a general Drive proxy.
  if (meta.trashed || !meta.mimeType?.startsWith("image/")) {
    throw new ImageNotFoundError();
  }

  if (size !== "full" && meta.thumbnailLink) {
    const copy = await openCopy(meta.thumbnailLink);
    if (copy) return copy;
    // No thumbnail yet (e.g. just uploaded): fall through to the original.
  }

  try {
    // Retries cover opening the stream; once bytes flow there is no retry.
    const res = await withRetry(() =>
      drive.files.get({ fileId, alt: "media" }, { responseType: "stream" }),
    );
    return {
      body: toWebStream(res),
      contentType: meta.mimeType,
      name: size === "full" ? (meta.name ?? undefined) : undefined,
      contentLength: res.headers?.["content-length"] as string | undefined,
    };
  } catch (e) {
    if (isNotFound(e)) throw new ImageNotFoundError();
    throw e;
  }
}
