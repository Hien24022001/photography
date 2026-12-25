import { notFound, redirect } from "next/navigation";

import { getCurrentUser } from "./dal";

/**
 * Secure check for protected pages and actions: verifies the session against
 * Redis and the account against the database. The proxy only checks that a
 * cookie exists, so this is what actually keeps anonymous visitors out.
 */
export async function requireUser() {
  const user = await requireSignedIn();
  // Accounts with a generated password can't do anything until they replace it.
  if (user.mustChangePassword) redirect("/change-password");
  return user;
}

/** Signed in, whether or not a password change is still pending. */
export async function requireSignedIn() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Admins only. Everyone else gets a 404, so the area's existence isn't revealed. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}
