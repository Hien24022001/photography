import { cache } from "react";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";

import { getSession } from "./session";

/**
 * The signed-in user, or null. Returns only safe fields (never the hash).
 * Memoized per render pass; Server Actions should still call it themselves.
 */
export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      mustChangePassword: users.mustChangePassword,
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  // Account deleted while the session was live: treat as signed out.
  return user ?? null;
});
