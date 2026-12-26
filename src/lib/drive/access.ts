import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { folderMappings } from "@/db/schema";

import { getDriveNode } from "./lineage";

type Viewer = { id: string; role: string };

// The photographer puts finished edits in a subfolder with this name.
const EDITED_FOLDER_NAME = "edited";

/** Drive folder ids mapped to this user, read from the database every time. */
export async function getMappedFolderIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: folderMappings.driveFolderId })
    .from(folderMappings)
    .where(eq(folderMappings.userId, userId));
  return rows.map((r) => r.id);
}

/**
 * The user's own mapped folders, for listing on their gallery. Names are the
 * ones saved when the folder was mapped, so no Drive call is needed.
 */
export async function getMappedFolders(userId: string) {
  return db
    .select({ id: folderMappings.driveFolderId, name: folderMappings.folderName })
    .from(folderMappings)
    .where(eq(folderMappings.userId, userId))
    .orderBy(asc(folderMappings.folderName));
}

/**
 * Is this folder one of the viewer's mapped folders, or the `edited`
 * subfolder directly inside one? Every gallery request must pass this.
 *
 * Admins (the photographer) may see everything. Everyone else is denied by
 * default: no mapping, an unknown folder, or an unreadable one all mean "no".
 * Transient Drive failures throw, so callers can answer "try again" instead
 * of a misleading "not found".
 */
export async function canViewFolder(
  viewer: Viewer,
  folderId: string,
): Promise<boolean> {
  if (viewer.role === "admin") return true;
  if (viewer.role !== "client") return false;

  const mapped = await getMappedFolderIds(viewer.id);
  return isMappedOrEditedChild(mapped, folderId);
}

/**
 * May this user view this Drive file? A client may, if the file sits directly
 * in one of their mapped folders or in its `edited` subfolder.
 */
export async function canViewImage(
  viewer: Viewer,
  fileId: string,
): Promise<boolean> {
  if (viewer.role === "admin") return true;
  if (viewer.role !== "client") return false;

  const mapped = await getMappedFolderIds(viewer.id);
  if (mapped.length === 0) return false; // nothing mapped: skip Drive entirely

  const file = await getDriveNode(fileId);
  if (!file) return false;

  for (const parent of file.parents) {
    if (await isMappedOrEditedChild(mapped, parent)) return true;
  }
  return false;
}

async function isMappedOrEditedChild(
  mapped: string[],
  folderId: string,
): Promise<boolean> {
  if (mapped.includes(folderId)) return true;
  if (mapped.length === 0) return false;

  const folder = await getDriveNode(folderId);
  if (!folder) return false;
  return (
    folder.name.toLowerCase() === EDITED_FOLDER_NAME &&
    folder.parents.some((p) => mapped.includes(p))
  );
}
