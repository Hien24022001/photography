import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { favorites } from "@/db/schema";

/** Heart a photo. Hearting it again changes nothing. */
export async function addFavorite(userId: string, fileId: string) {
  await db
    .insert(favorites)
    .values({ userId, driveFileId: fileId })
    .onConflictDoNothing();
}

/** Un-heart a photo. Removing one that isn't hearted changes nothing. */
export async function removeFavorite(userId: string, fileId: string) {
  await db
    .delete(favorites)
    .where(
      and(eq(favorites.userId, userId), eq(favorites.driveFileId, fileId)),
    );
}

/** Drive file ids this user has hearted. */
export async function getFavoriteIds(userId: string): Promise<Set<string>> {
  const rows = await db
    .select({ id: favorites.driveFileId })
    .from(favorites)
    .where(eq(favorites.userId, userId));
  return new Set(rows.map((r) => r.id));
}
