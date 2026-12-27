import { and, asc, count, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { comments, users } from "@/db/schema";

import type { Comment } from "./constants";

export async function addComment(userId: string, fileId: string, body: string) {
  const [comment] = await db
    .insert(comments)
    .values({ userId, driveFileId: fileId, body })
    .returning({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
    });
  return { ...comment, author: null };
}

/**
 * The notes on a photo, oldest first. Without `everyone`, only the reader's own
 * ever leave the database.
 */
export async function listComments(
  fileId: string,
  { readerId, everyone }: { readerId: string; everyone: boolean },
) {
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      userId: comments.userId,
      email: users.email,
      role: users.role,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .where(
      and(
        eq(comments.driveFileId, fileId),
        everyone ? undefined : eq(comments.userId, readerId),
      ),
    )
    .orderBy(asc(comments.createdAt));

  return rows.map(({ userId, email, role, createdAt, ...rest }) => ({
    ...rest,
    createdAt: createdAt.toISOString(),
    author:
      userId === readerId ? null : role === "admin" ? "Photographer" : email,
  })) satisfies Comment[];
}

/** How many notes each of these photos has. Photos with none are left out. */
export async function countComments(fileIds: string[]) {
  if (fileIds.length === 0) return new Map<string, number>();
  const rows = await db
    .select({ id: comments.driveFileId, total: count() })
    .from(comments)
    .where(inArray(comments.driveFileId, fileIds))
    .groupBy(comments.driveFileId);
  return new Map(rows.map((r) => [r.id, r.total]));
}
