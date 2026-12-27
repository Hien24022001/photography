import type { NextRequest } from "next/server";

import { attachment } from "@/lib/download";
import { getCurrentUser } from "@/lib/auth/dal";
import { canViewFolder, getMappedFolders } from "@/lib/drive/access";
import {
  listEditedImagesCached,
  listFolderImagesCached,
} from "@/lib/drive/cache";
import { assertDriveId } from "@/lib/drive/list";
import { getFavoriteIds } from "@/lib/favorites/store";
import { matchEdits } from "@/lib/gallery/match";
import { zipPhotos } from "@/lib/gallery/zip";

// A zip is sent as it is built, so the request lasts as long as the download.
export const maxDuration = 300;

// GET /api/folders/:folderId/zip?set=workbook|edited
//
// One zip of original files: the client's favorite photos in this folder, or
// the finished edits of it.
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/folders/[folderId]/zip">,
) {
  const user = await getCurrentUser();
  if (!user) return plain(401, "Unauthorized");
  if (user.mustChangePassword) return plain(403, "Password change required");

  const set = request.nextUrl.searchParams.get("set");
  if (set !== "workbook" && set !== "edited") {
    return plain(400, "Invalid set");
  }

  const { folderId } = await ctx.params;
  try {
    assertDriveId(folderId);
  } catch {
    return plain(404, "Not found");
  }

  try {
    // For clients only. Someone else's folder gets the same answer as a missing
    // one.
    if (user.role !== "client" || !(await canViewFolder(user, folderId))) {
      return plain(404, "Not found");
    }

    const [folders, photos] = await Promise.all([
      getMappedFolders(user.id),
      set === "workbook"
        ? workbookPhotos(user.id, folderId)
        : editedPhotos(folderId),
    ]);
    if (photos.length === 0) return plain(404, "Nothing to download");

    const folder = folders.find((f) => f.id === folderId)?.name ?? "Gallery";
    const label = set === "workbook" ? "Workbook" : "Edited";
    return new Response(await zipPhotos(photos), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": attachment(`${folder} - ${label}.zip`),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    console.error("Zip download failed:", e);
    return plain(502, "Download unavailable");
  }
}

// Picked from the folder's own listing, so a favorite from a folder the client
// no longer has can't slip in.
async function workbookPhotos(userId: string, folderId: string) {
  const [images, favoriteIds] = await Promise.all([
    listFolderImagesCached(folderId),
    getFavoriteIds(userId),
  ]);
  return images.filter((image) => favoriteIds.has(image.id));
}

// The edits the client sees on the Edited tab: ones not matched to an original
// are held back until the photographer renames them.
async function editedPhotos(folderId: string) {
  const [images, edited] = await Promise.all([
    listFolderImagesCached(folderId),
    listEditedImagesCached(folderId),
  ]);
  const matches = matchEdits(images, edited);
  return edited.filter((image) => !matches.get(image.id)!.mismatch);
}

function plain(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
