import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { comments } from "@/db/schema";

const fields = {
  id: comments.id,
  body: comments.body,
  createdAt: comments.createdAt,
};

export async function addComment(userId: string, fileId: string, body: string) {
  const [comment] = await db
    .insert(comments)
    .values({ userId, driveFileId: fileId, body })
    .returning(fields);
  return comment;
}

/** What this user has written on a photo, oldest first. */
export async function listOwnComments(userId: string, fileId: string) {
  return db
    .select(fields)
    .from(comments)
    .where(and(eq(comments.driveFileId, fileId), eq(comments.userId, userId)))
    .orderBy(asc(comments.createdAt));
}
