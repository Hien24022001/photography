import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const canViewImage = vi.fn();
const openImage = vi.fn();
const verifyImageSignature = vi.fn();

class ImageNotFoundError extends Error {}

vi.mock("@/lib/auth/dal", () => ({ getCurrentUser }));
vi.mock("@/lib/drive/access", () => ({ canViewImage }));
vi.mock("@/lib/drive/image", () => ({ openImage, ImageNotFoundError }));
vi.mock("@/lib/drive/signed-url", () => ({ verifyImageSignature }));

const { GET } = await import("./route");

function call(query = "", fileId = "file123456789") {
  const url = `http://localhost/api/images/${fileId}${query}`;
  const req = Object.assign(new Request(url), {
    nextUrl: new URL(url),
  });
  return GET(req as never, { params: Promise.resolve({ fileId }) } as never);
}

const admin = { id: "1", email: "p", role: "admin", mustChangePassword: false };

beforeEach(() => {
  vi.resetAllMocks();
  getCurrentUser.mockResolvedValue(admin);
  canViewImage.mockResolvedValue(true);
  verifyImageSignature.mockReturnValue(true);
  openImage.mockResolvedValue({
    body: new Response("img").body,
    contentType: "image/jpeg",
    contentLength: "3",
  });
});

describe("GET /api/images/:fileId", () => {
  it("returns 401 for anonymous users without touching Drive", async () => {
    getCurrentUser.mockResolvedValue(null);
    const res = await call();
    expect(res.status).toBe(401);
    expect(openImage).not.toHaveBeenCalled();
  });

  it("returns 403 while a password change is pending", async () => {
    getCurrentUser.mockResolvedValue({ ...admin, mustChangePassword: true });
    const res = await call();
    expect(res.status).toBe(403);
    expect(openImage).not.toHaveBeenCalled();
  });

  it("returns 403 for a bad, expired or someone else's link, before any access check", async () => {
    verifyImageSignature.mockReturnValue(false);
    const res = await call("?size=thumb&exp=1&sig=bad");
    expect(res.status).toBe(403);
    expect(canViewImage).not.toHaveBeenCalled();
    expect(openImage).not.toHaveBeenCalled();
  });

  it("verifies the link against the signed-in user, file, size and params", async () => {
    await call("?size=full&exp=123&sig=abc");
    expect(verifyImageSignature).toHaveBeenCalledWith(
      "1",
      "file123456789",
      "full",
      "123",
      "abc",
    );
  });

  it("returns 404 (not 403) when the user may not view the file", async () => {
    canViewImage.mockResolvedValue(false);
    const res = await call();
    expect(res.status).toBe(404);
    expect(openImage).not.toHaveBeenCalled();
  });

  it("fails closed with 502 when the access check can't run", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    canViewImage.mockRejectedValue(new Error("Drive down"));
    const res = await call();
    expect(res.status).toBe(502);
    expect(openImage).not.toHaveBeenCalled();
  });

  it("rejects an unknown size", async () => {
    expect((await call("?size=huge")).status).toBe(400);
  });

  it("defaults to thumb and streams with safe headers", async () => {
    const res = await call();
    expect(openImage).toHaveBeenCalledWith("file123456789", "thumb");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    // Thumbnails: short private cache, keyed to the session cookie.
    expect(res.headers.get("cache-control")).toBe("private, max-age=300");
    expect(res.headers.get("vary")).toBe("Cookie");
    expect(await res.text()).toBe("img");
  });

  it("never lets the browser keep full-size images", async () => {
    const res = await call("?size=full");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("vary")).toBe("Cookie");
  });

  it("passes size=full through", async () => {
    await call("?size=full");
    expect(openImage).toHaveBeenCalledWith("file123456789", "full");
  });

  it("sends a download as an attachment under its Drive name", async () => {
    openImage.mockResolvedValue({
      body: new Response("img").body,
      contentType: "image/jpeg",
      name: 'Hiền "1" (a).jpg',
    });
    const res = await call("?size=full&download=1");
    expect(res.headers.get("content-disposition")).toBe(
      `attachment; filename="Hi_n _1_ (a).jpg"; filename*=UTF-8''Hi%E1%BB%81n%20%221%22%20%28a%29.jpg`,
    );
  });

  it("shows images inline unless a download is asked for", async () => {
    const res = await call("?size=full");
    expect(res.headers.get("content-disposition")).toBe("inline");
  });

  it("only downloads the original", async () => {
    expect((await call("?size=thumb&download=1")).status).toBe(400);
    expect(openImage).not.toHaveBeenCalled();
  });

  it("checks access before a download too", async () => {
    canViewImage.mockResolvedValue(false);
    expect((await call("?size=full&download=1")).status).toBe(404);
    expect(openImage).not.toHaveBeenCalled();
  });

  it("returns 404 when Drive says not found", async () => {
    openImage.mockRejectedValue(new ImageNotFoundError());
    expect((await call()).status).toBe(404);
  });

  it("returns 502 without leaking Drive error details", async () => {
    openImage.mockRejectedValue(new Error("secret drive internals"));
    const res = await call();
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("secret");
  });
});
