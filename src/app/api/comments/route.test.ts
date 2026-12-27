import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  canDiscuss: vi.fn(),
  addComment: vi.fn(),
  listComments: vi.fn(),
  getFileVersion: vi.fn(),
}));

vi.mock("@/lib/auth/dal", () => ({ getCurrentUser: m.getCurrentUser }));
vi.mock("@/lib/drive/access", () => ({ canDiscuss: m.canDiscuss }));
vi.mock("@/lib/comments/store", () => ({
  addComment: m.addComment,
  listComments: m.listComments,
}));
vi.mock("@/lib/drive/list", () => ({
  assertDriveId: (id: string) => {
    if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) throw new Error("bad id");
  },
}));

vi.mock("@/lib/drive/version", () => ({ getFileVersion: m.getFileVersion }));

import { GET, POST } from "./route";

const FILE = "file_1234567890";
const client = { id: "u1", role: "client", mustChangePassword: false };
const saved = { id: "c1", body: "Brighter?", createdAt: "2026-12-27" };

const get = (imageId = FILE) =>
  GET(new Request(`http://test/api/comments?imageId=${imageId}`));
const send = (body: string) =>
  POST(new Request("http://test/api/comments", { method: "POST", body }));
const post = (body = "Brighter?", imageId = FILE) =>
  send(JSON.stringify({ imageId, body }));

beforeEach(() => {
  vi.resetAllMocks();
  m.getCurrentUser.mockResolvedValue(client);
  m.canDiscuss.mockResolvedValue(true);
  m.getFileVersion.mockResolvedValue("v1");
  m.addComment.mockResolvedValue(saved);
  m.listComments.mockResolvedValue([saved]);
});

describe("POST /api/comments", () => {
  it("saves the trimmed comment and returns it", async () => {
    const res = await post("  Brighter?\n");
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual(saved);
    expect(m.addComment).toHaveBeenCalledWith("u1", FILE, "Brighter?", "v1");
  });

  it.each([
    ["blank", JSON.stringify({ imageId: FILE, body: "  \n " })],
    ["too long", JSON.stringify({ imageId: FILE, body: "a".repeat(2001) })],
    ["without a photo", JSON.stringify({ body: "Hi" })],
    ["not JSON", "hi"],
  ])("refuses a comment that is %s", async (_what, body) => {
    expect((await send(body)).status).toBe(400);
    expect(m.addComment).not.toHaveBeenCalled();
  });

  it.each([
    ["signed out", null, 401],
    ["password change pending", { ...client, mustChangePassword: true }, 403],
  ])("refuses someone %s", async (_who, user, status) => {
    m.getCurrentUser.mockResolvedValue(user);
    expect((await post()).status).toBe(status);
    expect(m.addComment).not.toHaveBeenCalled();
  });

  it("saves the photographer's reply under their own account", async () => {
    m.getCurrentUser.mockResolvedValue({ ...client, id: "a1", role: "admin" });
    expect((await post()).status).toBe(201);
    expect(m.addComment).toHaveBeenCalledWith("a1", FILE, "Brighter?", "v1");
  });

  it("answers 404 for a photo the visitor can't discuss", async () => {
    m.canDiscuss.mockResolvedValue(false);
    expect((await post()).status).toBe(404);
    expect(m.addComment).not.toHaveBeenCalled();
  });

  it("saves nothing when access can't be checked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.canDiscuss.mockRejectedValue(new Error("Drive down"));
    expect((await post()).status).toBe(502);
    expect(m.addComment).not.toHaveBeenCalled();
  });
});

describe("GET /api/comments", () => {
  it("doesn't give a client everyone's comments", async () => {
    const res = await get();
    expect(await res.json()).toEqual([saved]);
    expect(m.listComments).toHaveBeenCalledWith(
      FILE,
      { readerId: "u1", everyone: false },
      "v1",
    );
  });

  it("lists every comment for the photographer", async () => {
    m.getCurrentUser.mockResolvedValue({ ...client, id: "a1", role: "admin" });
    await get();
    expect(m.listComments).toHaveBeenCalledWith(
      FILE,
      { readerId: "a1", everyone: true },
      "v1",
    );
  });

  it("answers 404 for a junk id without checking Drive", async () => {
    expect((await get("x")).status).toBe(404);
    expect(m.canDiscuss).not.toHaveBeenCalled();
  });

  it("shows nothing for a photo the visitor can't discuss", async () => {
    m.canDiscuss.mockResolvedValue(false);
    expect((await get()).status).toBe(404);
    expect(m.listComments).not.toHaveBeenCalled();
  });
});
