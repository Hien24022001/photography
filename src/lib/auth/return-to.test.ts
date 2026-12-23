import { describe, expect, it } from "vitest";

import { defaultLandingPath, isSafeReturnPath } from "./return-to";

describe("isSafeReturnPath", () => {
  it.each(["/gallery", "/admin", "/gallery/abc", "/admin/clients/42"])(
    "accepts %s",
    (path) => expect(isSafeReturnPath(path)).toBe(true),
  );

  it.each([
    "//evil.com",
    "https://evil.com",
    "/\\evil.com",
    "/login",
    "/",
    "/gallery/../login",
    "/gallery?x=1",
    "/gallery//x",
    "gallery",
    "",
  ])("rejects %s", (path) => expect(isSafeReturnPath(path)).toBe(false));

  it("rejects non-strings", () => {
    expect(isSafeReturnPath(undefined)).toBe(false);
    expect(isSafeReturnPath(null)).toBe(false);
    expect(isSafeReturnPath(42)).toBe(false);
  });
});

describe("defaultLandingPath", () => {
  it("sends clients to the gallery and admins to the dashboard", () => {
    expect(defaultLandingPath("client")).toBe("/gallery");
    expect(defaultLandingPath("admin")).toBe("/admin");
  });

  it("only ever returns an allowed return path", () => {
    expect(isSafeReturnPath(defaultLandingPath("client"))).toBe(true);
    expect(isSafeReturnPath(defaultLandingPath("admin"))).toBe(true);
  });
});
