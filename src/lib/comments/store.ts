import { and, asc, count, eq, inArray, or } from "drizzle-orm";

import { db } from "@/db";
import { comments, users } from "@/db/schema";

import type { Comment } from "./constants";

export async function addComment(
  userId: string,
  fileId: string,
  body: string,
  fileVersion: string | null,
) {
  const [comment] = await db
    .insert(comments)
    .values({ userId, driveFileId: fileId, body, fileVersion })
    .returning({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
    });
  return { ...comment, author: null, earlier: false };
}

export type Reader = { readerId: string; everyone: boolean };

/**
 * Which notes a reader may see, for queries joined to their authors. Without
 * `everyone` that is their own and the photographer's replies: another client's
 * notes never leave the database.
 */
export function visibleTo({ readerId, everyone }: Reader) {
  return everyone
    ? undefined
    : or(eq(comments.userId, readerId), eq(users.role, "admin"));
}

/**
 * The notes on a photo that the reader may see, oldest first, marked when they
 * were written about other contents than the file has now.
 */
export async function listComments(
  fileId: string,
  reader: Reader,
  currentVersion: string | null,
) {
  const { readerId } = reader;
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      fileVersion: comments.fileVersion,
      userId: comments.userId,
      email: users.email,
      role: users.role,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .where(and(eq(comments.driveFileId, fileId), visibleTo(reader)))
    .orderBy(asc(comments.createdAt));

  return rows.map(
    ({ userId, email, role, createdAt, fileVersion, ...rest }) => ({
      ...rest,
      createdAt: createdAt.toISOString(),
      author:
        userId === readerId ? null : role === "admin" ? "Photographer" : email,
      earlier: isEarlier(fileVersion, currentVersion),
    }),
  ) satisfies Comment[];
}

/** Unknown on either side means no claim is made. */
export function isEarlier(written: string | null, current: string | null) {
  return written !== null && current !== null && written !== current;
}

/**
 * How many notes the reader would see on each of these photos. Photos with none
 * are left out.
 */
export async function countComments(fileIds: string[], reader: Reader) {
  if (fileIds.length === 0) return new Map<string, number>();
  const rows = await db
    .select({ id: comments.driveFileId, total: count() })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.userId))
    .where(and(inArray(comments.driveFileId, fileIds), visibleTo(reader)))
    .groupBy(comments.driveFileId);
  return new Map(rows.map((r) => [r.id, r.total]));
}
