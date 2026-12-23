// Where to send the user after login. The proxy stores the page they were
// trying to reach in a short-lived cookie; the login action reads it back.
// Only known private areas are accepted, so it can never become an open redirect.

export const RETURN_COOKIE = "return-to";
export const RETURN_TTL_SECONDS = 10 * 60;

/** True for "/gallery", "/admin" and their sub-paths made of safe characters. */
export function isSafeReturnPath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    /^\/(gallery|admin)(\/[A-Za-z0-9._~-]+)*$/.test(path) &&
    !path.includes("..")
  );
}

/** Where a user lands after login when they weren't headed anywhere specific. */
export function defaultLandingPath(role: "client" | "admin"): string {
  return role === "admin" ? "/admin" : "/gallery";
}
