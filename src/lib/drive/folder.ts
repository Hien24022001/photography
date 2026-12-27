import type { drive_v3 } from "@googleapis/drive";

import { getDriveClient } from "./client";
import { assertDriveId, FOLDER_MIME } from "./list";
import { driveStatus, isTransientDriveError, withRetry } from "./retry";

/**
 * Accepts what a photographer is likely to paste: a Drive folder link
 * (".../folders/<id>?usp=sharing", ".../open?id=<id>") or the bare id.
 * Returns null if no valid id can be found.
 */
export function parseFolderInput(input: string): string | null {
  const text = input.trim();
  let candidate = text;

  if (/^https?:\/\//i.test(text)) {
    let url: URL;
    try {
      url = new URL(text);
    } catch {
      return null;
    }
    if (url.hostname !== "drive.google.com") return null;
    candidate =
      url.pathname.match(/\/folders\/([^/?#]+)/)?.[1] ??
      url.searchParams.get("id") ??
      "";
  }

  try {
    assertDriveId(candidate);
  } catch {
    return null;
  }
  return candidate;
}

export class FolderUnavailableError extends Error {
  constructor(
    message: string,
    /** Which message it is, so it can be shown in another language. */
    readonly code: "folderNotFound" | "notFolder" | "driveDown",
  ) {
    super(message);
    this.name = "FolderUnavailableError";
  }
}

/**
 * Confirms the id is a folder our service account can read, and returns its
 * name. Fails with a message safe to show to the photographer.
 */
export async function getFolderInfo(
  folderId: string,
  drive: drive_v3.Drive = getDriveClient(),
): Promise<{ id: string; name: string }> {
  assertDriveId(folderId);
  try {
    const res = await withRetry(() =>
      drive.files.get({
        fileId: folderId,
        fields: "id, name, mimeType, trashed",
      }),
    );
    const f = res.data;
    if (!f.id || !f.name || f.trashed)
      throw new FolderUnavailableError(NOT_FOUND, "folderNotFound");
    if (f.mimeType !== FOLDER_MIME) {
      throw new FolderUnavailableError(
        "That link is a file, not a folder.",
        "notFolder",
      );
    }
    return { id: f.id, name: f.name };
  } catch (e) {
    if (e instanceof FolderUnavailableError) throw e;
    const status = driveStatus(e);
    if (status === 404 || (status === 403 && !isTransientDriveError(e))) {
      throw new FolderUnavailableError(NOT_FOUND, "folderNotFound");
    }
    throw new FolderUnavailableError(
      "Google Drive is not responding. Try again in a moment.",
      "driveDown",
    );
  }
}

const NOT_FOUND =
  "Folder not found. Check the link, and that the folder is shared with the app's Google service account.";
