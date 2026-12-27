"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/guards";
import { getMappedFolderIds } from "@/lib/drive/access";
import { listFolderImagesCached } from "@/lib/drive/cache";
import { assertDriveId } from "@/lib/drive/list";
import { lockPicks } from "@/lib/favorites/lock";
import { getFavoriteIds } from "@/lib/favorites/store";
import { getT } from "@/lib/i18n/server";

/** The client says their picks in this folder are final. */
export async function completePicks(
  folderId: string,
): Promise<{ error?: string }> {
  const user = await requireUser();
  const { picks: text } = await getT();
  const failed = { error: text.failed };
  if (user.role !== "client") return failed;

  try {
    assertDriveId(folderId);
    // Their own mapped folder only.
    if (!(await getMappedFolderIds(user.id)).includes(folderId)) return failed;

    const [images, picked] = await Promise.all([
      listFolderImagesCached(folderId),
      getFavoriteIds(user.id),
    ]);
    if (!images.some((image) => picked.has(image.id))) {
      return { error: text.needOne };
    }
    await lockPicks(user.id, folderId);
  } catch (e) {
    console.error("Completing picks failed:", e);
    return failed;
  }

  revalidatePath(`/gallery/${folderId}`);
  return {};
}
