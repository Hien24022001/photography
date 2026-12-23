import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE, SESSION_ID_PATTERN } from "@/lib/auth/constants";
import {
  RETURN_COOKIE,
  RETURN_TTL_SECONDS,
  isSafeReturnPath,
} from "@/lib/auth/return-to";

// First line of defence: a fast, optimistic check that only looks at the
// session cookie (no Redis/DB here; this runs on every request, including
// prefetches). It cannot tell a live session from an expired or forged one, so
// every protected page ALSO verifies the session server-side (see guards.ts).
export function proxy(request: NextRequest) {
  const id = request.cookies.get(SESSION_COOKIE)?.value;
  if (id && SESSION_ID_PATTERN.test(id)) return NextResponse.next();

  const response = NextResponse.redirect(new URL("/login", request.url));

  // Remember where they were headed so login can send them back.
  const { pathname } = request.nextUrl;
  if (isSafeReturnPath(pathname)) {
    response.cookies.set(RETURN_COOKIE, pathname, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: RETURN_TTL_SECONDS,
    });
  }
  return response;
}

// "/:path*" also matches the bare "/gallery" and "/admin".
export const config = {
  matcher: ["/gallery/:path*", "/admin/:path*"],
};
