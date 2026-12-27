import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  canViewImage: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  picksAreLocked: vi.fn(),
}));

vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: m.getCurrentUser }));
vi.mock("@/lib/favorites/lock", () => ({
  picksAreLocked: m.picksAreLocked,
}));
vi.mock("@/lib/drive/access", () => ({ canViewImage: m.canViewImage }));
vi.mock("@/lib/favorites/store", () => ({
  addFavorite: m.addFavorite,
  removeFavorite: m.removeFavorite,
}));
vi.mock("@/lib/drive/list", () => ({
  assertDriveId: (id: string) => {
    if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) throw new Error("bad id");
  },
}));

import { DELETE, POST } from "./route";

const FILE = "file_1234567890";
const client = { id: "u1", role: "client", mustChangePassword: false };

const call = (handler: typeof POST, imageId: string) =>
  handler(new Request("http://test"), {
    params: Promise.resolve({ imageId }),
  });
const post = (imageId = FILE) => call(POST, imageId);
const del = (imageId = FILE) => call(DELETE, imageId);

beforeEach(() => {
  vi.resetAllMocks();
  m.getCurrentUser.mockResolvedValue(client);
  m.canViewImage.mockResolvedValue(true);
});

describe("POST /api/favorites/:imageId", () => {
  it("saves the photo for the signed-in client", async () => {
    expect((await post()).status).toBe(204);
    expect(m.addFavorite).toHaveBeenCalledWith("u1", FILE);
  });

  it.each([
    ["signed out", null, 401],
    ["password change pending", { ...client, mustChangePassword: true }, 403],
    ["an admin", { ...client, role: "admin" }, 403],
  ])("refuses someone %s", async (_who, user, status) => {
    m.getCurrentUser.mockResolvedValue(user);
    expect((await post()).status).toBe(status);
    expect(m.addFavorite).not.toHaveBeenCalled();
  });

  it("answers 404 for a junk id without checking Drive", async () => {
    expect((await post("../x")).status).toBe(404);
    expect(m.canViewImage).not.toHaveBeenCalled();
  });

  it("answers 404 for a photo outside the client's folders", async () => {
    m.canViewImage.mockResolvedValue(false);
    expect((await post()).status).toBe(404);
    expect(m.addFavorite).not.toHaveBeenCalled();
  });

  it("changes nothing once the picks are complete", async () => {
    m.picksAreLocked.mockResolvedValue(true);
    expect((await post()).status).toBe(409);
    expect((await del()).status).toBe(409);
    expect(m.addFavorite).not.toHaveBeenCalled();
    expect(m.removeFavorite).not.toHaveBeenCalled();
  });

  it("saves nothing when access can't be checked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.canViewImage.mockRejectedValue(new Error("Drive down"));
    expect((await post()).status).toBe(502);
    expect(m.addFavorite).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/favorites/:imageId", () => {
  it("removes the signed-in client's heart", async () => {
    expect((await del()).status).toBe(204);
    expect(m.removeFavorite).toHaveBeenCalledWith("u1", FILE);
    expect(m.addFavorite).not.toHaveBeenCalled();
  });

  it("refuses someone signed out", async () => {
    m.getCurrentUser.mockResolvedValue(null);
    expect((await del()).status).toBe(401);
    expect(m.removeFavorite).not.toHaveBeenCalled();
  });

  it("answers 404 for a photo outside the client's folders", async () => {
    m.canViewImage.mockResolvedValue(false);
    expect((await del()).status).toBe(404);
    expect(m.removeFavorite).not.toHaveBeenCalled();
  });
});
