/** Longest comment accepted, in characters. */
export const MAX_COMMENT_LENGTH = 2000;

export type Comment = {
  id: string;
  body: string;
  createdAt: string;
  /** Who wrote it, or null for the person reading. */
  author: string | null;
  /** Written before the latest upload of this photo. */
  earlier: boolean;
};
