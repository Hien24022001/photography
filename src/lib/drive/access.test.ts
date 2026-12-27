import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  mapped: [] as string[],
  getDriveNode: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: async () => m.mapped.map((id) => ({ id })),
      }),
    }),
  },
}));
vi.mock("@/db/schema", () => ({
  folderMappings: { driveFolderId: "driveFolderId", userId: "userId" },
}));
vi.mock("./lineage", () => ({ getDriveNode: m.getDriveNode }));

import { canDiscuss, canViewFolder, canViewImage } from "./access";

const FOLDER = "1MappedFolderIdxxxxxxx";
const OTHER = "1OtherFolderIdxxxxxxxx";
const EDITED = "1EditedFolderIdxxxxxxx";
const FILE = "1FileIdxxxxxxxxxxxxxxxx";

const client = { id: "u1", role: "client" };
const admin = { id: "a1", role: "admin" };

// A tiny fake Drive tree.
const tree: Record<string, { name: string; parents: string[] } | null> = {
  [FILE]: { name: "a.jpg", parents: [FOLDER] },
  edited1: { name: "b.jpg", parents: [EDITED] },
  other1: { name: "c.jpg", parents: [OTHER] },
  orphan: { name: "d.jpg", parents: [] },
  [FOLDER]: { name: "Smith wedding", parents: ["root"] },
  [EDITED]: { name: "Edited", parents: [FOLDER] },
  [OTHER]: { name: "Jones", parents: ["root"] },
  nested: { name: "Edited", parents: [OTHER] }, // "edited" in someone else's folder
  gone: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  m.mapped = [FOLDER];
  m.getDriveNode.mockImplementation(async (id: string) =>
    id in tree && tree[id] ? { id, ...tree[id]! } : null,
  );
});

describe("canViewImage", () => {
  it("lets admins see any image without asking Drive", async () => {
    expect(await canViewImage(admin, "other1")).toBe(true);
    expect(m.getDriveNode).not.toHaveBeenCalled();
  });

  it("allows a file directly in a mapped folder", async () => {
    expect(await canViewImage(client, FILE)).toBe(true);
  });

  it("allows a file in the mapped folder's edited subfolder", async () => {
    expect(await canViewImage(client, "edited1")).toBe(true);
  });

  it("denies another client's file", async () => {
    expect(await canViewImage(client, "other1")).toBe(false);
  });

  it("denies a file in an 'edited' folder that belongs to someone else", async () => {
    tree.nestedFile = { name: "e.jpg", parents: ["nested"] };
    expect(await canViewImage(client, "nestedFile")).toBe(false);
  });

  it("denies files with no parents, and files Drive can't find", async () => {
    expect(await canViewImage(client, "orphan")).toBe(false);
    expect(await canViewImage(client, "gone")).toBe(false);
  });

  it("denies everything, without asking Drive, when nothing is mapped", async () => {
    m.mapped = [];
    expect(await canViewImage(client, FILE)).toBe(false);
    expect(m.getDriveNode).not.toHaveBeenCalled();
  });

  it("reads the mappings fresh each time, so revoking takes effect at once", async () => {
    expect(await canViewImage(client, FILE)).toBe(true);
    m.mapped = [];
    expect(await canViewImage(client, FILE)).toBe(false);
  });

  it("lets a transient Drive failure surface instead of answering", async () => {
    m.getDriveNode.mockRejectedValue(new Error("Drive down"));
    await expect(canViewImage(client, FILE)).rejects.toThrow("Drive down");
  });

  it.each(["", "ADMIN", "anything-else"])("denies role %j", async (role) => {
    expect(await canViewImage({ id: "1", role }, FILE)).toBe(false);
  });
});

describe("canViewFolder", () => {
  it("allows admins anywhere", async () => {
    expect(await canViewFolder(admin, OTHER)).toBe(true);
  });

  it("allows a mapped folder without asking Drive", async () => {
    expect(await canViewFolder(client, FOLDER)).toBe(true);
    expect(m.getDriveNode).not.toHaveBeenCalled();
  });

  it("allows the edited subfolder of a mapped folder", async () => {
    expect(await canViewFolder(client, EDITED)).toBe(true);
  });

  it("denies other folders, including someone else's edited folder", async () => {
    expect(await canViewFolder(client, OTHER)).toBe(false);
    expect(await canViewFolder(client, "nested")).toBe(false);
    expect(await canViewFolder(client, "gone")).toBe(false);
  });

  it("denies unknown roles", async () => {
    expect(await canViewFolder({ id: "1", role: "x" }, FOLDER)).toBe(false);
  });
});

describe("canDiscuss", () => {
  it("accepts a file in the mapped folder's edited subfolder", async () => {
    expect(await canDiscuss(client, "edited1")).toBe(true);
  });

  it("rejects originals, other people's files and missing ones", async () => {
    tree.nestedFile = { name: "e.jpg", parents: ["nested"] };
    for (const id of [FILE, "other1", "nestedFile", "orphan", "gone"]) {
      expect(await canDiscuss(client, id)).toBe(false);
    }
  });

  it("rejects everything once the mapping is revoked", async () => {
    m.mapped = [];
    expect(await canDiscuss(client, "edited1")).toBe(false);
  });

  it("lets the photographer discuss any edit, but no originals", async () => {
    tree.nestedFile = { name: "e.jpg", parents: ["nested"] };
    expect(await canDiscuss(admin, "edited1")).toBe(true);
    expect(await canDiscuss(admin, "nestedFile")).toBe(true);
    expect(await canDiscuss(admin, FILE)).toBe(false);
    expect(await canDiscuss(admin, "gone")).toBe(false);
  });

  it("denies unknown roles", async () => {
    expect(await canDiscuss({ id: "1", role: "x" }, "edited1")).toBe(false);
  });
});
