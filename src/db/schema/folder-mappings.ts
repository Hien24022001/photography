import { pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { users } from "./users";

// Which Google Drive folder(s) a client may see. A client with no rows sees
// nothing. Enforcement on every request arrives in US12367.
export const folderMappings = pgTable(
  "folder_mappings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    driveFolderId: text("drive_folder_id").notNull(),
    // Drive's folder name when it was mapped, for display only.
    folderName: text("folder_name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Set when the client says their picks in this folder are final. Hearts are
    // locked while it is set; the photographer can clear it.
    picksCompletedAt: timestamp("picks_completed_at", { withTimezone: true }),
  },
  (t) => [unique("folder_mappings_user_folder_unique").on(t.userId, t.driveFolderId)],
);
