import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  del: vi.fn(),
}));

vi.mock("@/lib/auth/guards", () => ({ requireAdmin: m.requireAdmin }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(), welcomeEmail: vi.fn() }));
vi.mock("@/lib/drive/folder", () => ({
  FolderUnavailableError: class extends Error {},
  getFolderInfo: vi.fn(),
  parseFolderInput: vi.fn(),
}));
vi.mock("@/db", () => ({ db: { delete: m.del } }));
vi.mock("@/db/schema", () => ({ folderMappings: { id: "id" }, users: {} }));

import { unmapFolder } from "./actions";

const ID = "6f1c9b0e-2f3a-4c55-9d1e-0a1b2c3d4e5f";

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

beforeEach(() => {
  vi.resetAllMocks();
  m.requireAdmin.mockResolvedValue({ id: "admin", role: "admin" });
});

describe("unmapFolder", () => {
  it("requires an admin and does nothing otherwise", async () => {
    m.requireAdmin.mockRejectedValue(new Error("NOT_FOUND"));
    await expect(unmapFolder(form({ mappingId: ID }))).rejects.toThrow();
    expect(m.del).not.toHaveBeenCalled();
  });

  it("ignores a malformed id", async () => {
    await unmapFolder(form({ mappingId: "x'; drop table" }));
    expect(m.del).not.toHaveBeenCalled();
  });

  it("deletes the mapping and refreshes the page", async () => {
    const where = vi.fn();
    m.del.mockReturnValue({ where });
    await unmapFolder(form({ mappingId: ID }));
    expect(where).toHaveBeenCalledTimes(1);
    expect(m.revalidatePath).toHaveBeenCalledWith("/admin");
  });
});
