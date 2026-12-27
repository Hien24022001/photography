import { and, eq, isNotNull, isNull } from "drizzle-orm";

import { db } from "@/db";
import { folderMappings } from "@/db/schema";
import { getDriveNode } from "@/lib/drive/lineage";

/** Is this photo in a folder whose picks the client has marked complete? */
export async function picksAreLocked(
  userId: string,
  fileId: string,
): Promise<boolean> {
  const locked = await db
    .select({ id: folderMappings.driveFolderId })
    .from(folderMappings)
    .where(
      and(
        eq(folderMappings.userId, userId),
        isNotNull(folderMappings.picksCompletedAt),
      ),
    );
  if (locked.length === 0) return false; // nothing locked: skip Drive

  const file = await getDriveNode(fileId);
  return !!file?.parents.some((parent) => locked.some((f) => f.id === parent));
}

/** Marks a client's picks in one folder final. Doing it again changes nothing. */
export async function lockPicks(userId: string, folderId: string) {
  await db
    .update(folderMappings)
    .set({ picksCompletedAt: new Date() })
    .where(
      and(
        eq(folderMappings.userId, userId),
        eq(folderMappings.driveFolderId, folderId),
        isNull(folderMappings.picksCompletedAt),
      ),
    );
}
