import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { SESSION_COOKIE } from "@/lib/auth/constants";
import { RETURN_COOKIE } from "@/lib/auth/return-to";

import { config, proxy } from "./proxy";

const VALID_ID = "A".repeat(43);

function request(path: string, cookie?: string) {
  return new NextRequest(`http://localhost${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

const isRedirectToLogin = (res: Response) =>
  res.status === 307 &&
  new URL(res.headers.get("location")!).pathname === "/login";

describe("proxy", () => {
  it("redirects anonymous visitors from /gallery to /login", () => {
    expect(isRedirectToLogin(proxy(request("/gallery")))).toBe(true);
  });

  it("redirects anonymous visitors from /admin and sub-paths", () => {
    expect(isRedirectToLogin(proxy(request("/admin")))).toBe(true);
    expect(isRedirectToLogin(proxy(request("/admin/clients/42")))).toBe(true);
    expect(isRedirectToLogin(proxy(request("/gallery/abc")))).toBe(true);
  });

  it("lets requests with a well-formed session cookie through", () => {
    const res = proxy(request("/gallery", `${SESSION_COOKIE}=${VALID_ID}`));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("rejects malformed session cookies", () => {
    for (const value of ["", "short", "../../etc/passwd", "A".repeat(44)]) {
      const res = proxy(request("/admin", `${SESSION_COOKIE}=${value}`));
      expect(isRedirectToLogin(res)).toBe(true);
    }
  });

  it("remembers the requested page in an httpOnly cookie", () => {
    const res = proxy(request("/gallery/abc"));
    const setCookie = res.headers.get("set-cookie")!;
    expect(setCookie).toContain(`${RETURN_COOKIE}=%2Fgallery%2Fabc`);
    expect(setCookie.toLowerCase()).toContain("httponly");
  });
});

describe("proxy matcher", () => {
  it("covers the private areas only, including the bare paths", () => {
    expect(config.matcher).toEqual(["/gallery/:path*", "/admin/:path*"]);
  });
});
