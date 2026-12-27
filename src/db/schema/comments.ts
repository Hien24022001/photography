import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./users";

// Feedback on an edited photo. Keyed to the Drive file id, so it stays with the
// version it was written about.
export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    driveFileId: text("drive_file_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    // Fingerprint of the file's contents when the note was written. Null for
    // notes written before it was recorded.
    fileVersion: text("file_version"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("comments_file_created_idx").on(t.driveFileId, t.createdAt)],
);
