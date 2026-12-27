import type { NextRequest } from "next/server";

import { attachment } from "@/lib/download";
import { getCurrentUser } from "@/lib/auth/dal";
import { canViewFolder, getMappedFolders } from "@/lib/drive/access";
import { listFolderImagesCached } from "@/lib/drive/cache";
import { assertDriveId } from "@/lib/drive/list";
import { getFavoriteIds } from "@/lib/favorites/store";
import { zipPhotos } from "@/lib/gallery/zip";

// A zip is sent as it is built, so the request lasts as long as the download.
export const maxDuration = 300;

// GET /api/folders/:folderId/zip?set=workbook
//
// The client's favorite photos in this folder, as one zip of the originals.
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/folders/[folderId]/zip">,
) {
  const user = await getCurrentUser();
  if (!user) return plain(401, "Unauthorized");
  if (user.mustChangePassword) return plain(403, "Password change required");

  if (request.nextUrl.searchParams.get("set") !== "workbook") {
    return plain(400, "Invalid set");
  }

  const { folderId } = await ctx.params;
  try {
    assertDriveId(folderId);
  } catch {
    return plain(404, "Not found");
  }

  try {
    // Only clients have a Workbook. Someone else's folder gets the same answer
    // as a missing one.
    if (user.role !== "client" || !(await canViewFolder(user, folderId))) {
      return plain(404, "Not found");
    }

    const [folders, images, favoriteIds] = await Promise.all([
      getMappedFolders(user.id),
      listFolderImagesCached(folderId),
      getFavoriteIds(user.id),
    ]);
    // Picked from the folder's own listing, so a favorite from a folder the
    // client no longer has can't slip in.
    const picks = images.filter((image) => favoriteIds.has(image.id));
    if (picks.length === 0) return plain(404, "Nothing to download");

    const folder = folders.find((f) => f.id === folderId)?.name ?? "Gallery";
    return new Response(await zipPhotos(picks), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": attachment(`${folder} - Workbook.zip`),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    console.error("Zip download failed:", e);
    return plain(502, "Download unavailable");
  }
}

function plain(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
