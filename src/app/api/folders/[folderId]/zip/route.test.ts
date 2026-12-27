import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const canViewFolder = vi.fn();
const getMappedFolders = vi.fn();
const listFolderImagesCached = vi.fn();
const listEditedImagesCached = vi.fn();
const getFavoriteIds = vi.fn();
const zipPhotos = vi.fn();

vi.mock("@/lib/auth/dal", () => ({ getCurrentUser }));
vi.mock("@/lib/drive/access", () => ({ canViewFolder, getMappedFolders }));
vi.mock("@/lib/drive/cache", () => ({
  listEditedImagesCached,
  listFolderImagesCached,
}));
vi.mock("@/lib/drive/list", () => ({
  assertDriveId: (id: string) => {
    if (id.length < 10) throw new Error("bad id");
  },
}));
vi.mock("@/lib/favorites/store", () => ({ getFavoriteIds }));
vi.mock("@/lib/gallery/zip", () => ({ zipPhotos }));

const { GET } = await import("./route");

const FOLDER = "folder123456789";

function call(query = "?set=workbook", folderId = FOLDER) {
  const url = `http://localhost/api/folders/${folderId}/zip${query}`;
  const req = Object.assign(new Request(url), { nextUrl: new URL(url) });
  return GET(req as never, { params: Promise.resolve({ folderId }) } as never);
}

const client = { id: "7", role: "client", mustChangePassword: false };

beforeEach(() => {
  vi.resetAllMocks();
  getCurrentUser.mockResolvedValue(client);
  canViewFolder.mockResolvedValue(true);
  getMappedFolders.mockResolvedValue([{ id: FOLDER, name: "Wedding" }]);
  listFolderImagesCached.mockResolvedValue([
    { id: "one", name: "1.jpg" },
    { id: "two", name: "2.jpg" },
  ]);
  getFavoriteIds.mockResolvedValue(new Set(["two", "from-another-folder"]));
  zipPhotos.mockResolvedValue(new Response("zip").body);
});

describe("GET /api/folders/:folderId/zip", () => {
  it("zips only this folder's favorites, named after the folder", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(zipPhotos).toHaveBeenCalledWith([{ id: "two", name: "2.jpg" }]);
    expect(getFavoriteIds).toHaveBeenCalledWith("7");
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(res.headers.get("content-disposition")).toContain(
      'filename="Wedding - Workbook.zip"',
    );
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("zips the matched edits, holding back the unmatched ones", async () => {
    listEditedImagesCached.mockResolvedValue([
      { id: "edit-one", name: "1.png" },
      { id: "typo", name: "9.jpg" },
    ]);
    const res = await call("?set=edited");
    expect(res.status).toBe(200);
    expect(zipPhotos).toHaveBeenCalledWith([{ id: "edit-one", name: "1.png" }]);
    expect(res.headers.get("content-disposition")).toContain(
      'filename="Wedding - Edited.zip"',
    );
  });

  it("returns 404 when there are no edits yet", async () => {
    listEditedImagesCached.mockResolvedValue([]);
    expect((await call("?set=edited")).status).toBe(404);
    expect(zipPhotos).not.toHaveBeenCalled();
  });

  it("returns 404 for the edits of a folder that isn't theirs", async () => {
    canViewFolder.mockResolvedValue(false);
    expect((await call("?set=edited")).status).toBe(404);
    expect(listEditedImagesCached).not.toHaveBeenCalled();
  });

  it.each([
    ["anonymous visitors", null, 401],
    ["a pending password change", { ...client, mustChangePassword: true }, 403],
    ["the photographer", { ...client, role: "admin" }, 404],
  ])("refuses %s", async (_name, user, status) => {
    getCurrentUser.mockResolvedValue(user);
    expect((await call()).status).toBe(status);
    expect(zipPhotos).not.toHaveBeenCalled();
  });

  it("returns 404 for a folder that isn't theirs, without listing it", async () => {
    canViewFolder.mockResolvedValue(false);
    expect((await call()).status).toBe(404);
    expect(listFolderImagesCached).not.toHaveBeenCalled();
  });

  it("rejects an unknown set and a malformed folder id", async () => {
    expect((await call("?set=all")).status).toBe(400);
    expect((await call("?set=workbook", "x")).status).toBe(404);
    expect(canViewFolder).not.toHaveBeenCalled();
  });

  it("returns 404 when there is nothing to download", async () => {
    getFavoriteIds.mockResolvedValue(new Set());
    expect((await call()).status).toBe(404);
    expect(zipPhotos).not.toHaveBeenCalled();
  });

  it("returns 502 without leaking error details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    zipPhotos.mockRejectedValue(new Error("secret drive internals"));
    const res = await call();
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("secret");
  });
});
