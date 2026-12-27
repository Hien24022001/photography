import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getMappedFolderIds: vi.fn(),
  listFolderImagesCached: vi.fn(),
  getFavoriteIds: vi.fn(),
  lockPicks: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({ requireUser: m.requireUser }));
vi.mock("@/lib/drive/access", () => ({
  getMappedFolderIds: m.getMappedFolderIds,
}));
vi.mock("@/lib/drive/cache", () => ({
  listFolderImagesCached: m.listFolderImagesCached,
}));
vi.mock("@/lib/drive/list", () => ({ assertDriveId: () => {} }));
vi.mock("@/lib/favorites/lock", () => ({ lockPicks: m.lockPicks }));
vi.mock("@/lib/favorites/store", () => ({
  getFavoriteIds: m.getFavoriteIds,
}));

vi.mock("@/lib/i18n/server", async () => {
  const { en } = await import("@/lib/i18n/en");
  return { getT: async () => en };
});

import { completePicks } from "./actions";

beforeEach(() => {
  vi.resetAllMocks();
  m.requireUser.mockResolvedValue({ id: "u1", role: "client" });
  m.getMappedFolderIds.mockResolvedValue(["folder"]);
  m.listFolderImagesCached.mockResolvedValue([{ id: "a" }]);
  m.getFavoriteIds.mockResolvedValue(new Set(["a"]));
});

describe("completePicks", () => {
  it("locks the client's own folder", async () => {
    expect(await completePicks("folder")).toEqual({});
    expect(m.lockPicks).toHaveBeenCalledWith("u1", "folder");
  });

  it("refuses the photographer", async () => {
    m.requireUser.mockResolvedValue({ id: "a1", role: "admin" });
    expect((await completePicks("folder")).error).toBeDefined();
    expect(m.lockPicks).not.toHaveBeenCalled();
  });

  it("refuses a folder that isn't theirs", async () => {
    expect((await completePicks("other")).error).toBeDefined();
    expect(m.lockPicks).not.toHaveBeenCalled();
  });

  it("needs at least one pick in this folder", async () => {
    m.getFavoriteIds.mockResolvedValue(new Set(["elsewhere"]));
    expect((await completePicks("folder")).error).toMatch(/at least one/);
    expect(m.lockPicks).not.toHaveBeenCalled();
  });
});
