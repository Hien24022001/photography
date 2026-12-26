import type { drive_v3 } from "@googleapis/drive";
import { describe, expect, it, vi } from "vitest";

// Both import env-validated modules; these tests pass their own fakes.
vi.mock("./client", () => ({ getDriveClient: vi.fn() }));
vi.mock("@/lib/redis", () => ({ redis: {} }));

import { LINEAGE_TTL_SECONDS, getDriveNode } from "./lineage";

const ID = "1AbCdEfGhIjKlMnOpQrStUv";

function setup(get: () => Promise<unknown>, cached?: unknown) {
  const redis = {
    get: vi.fn().mockResolvedValue(cached ?? null),
    set: vi.fn().mockResolvedValue("OK"),
  };
  const drive = { files: { get } } as unknown as drive_v3.Drive;
  return { redis, drive };
}

describe("getDriveNode", () => {
  it("fetches from Drive and caches briefly", async () => {
    const get = vi.fn().mockResolvedValue({
      data: { id: ID, name: "a.jpg", parents: ["p1"] },
    });
    const { redis, drive } = setup(get);
    expect(await getDriveNode(ID, { drive, redis })).toEqual({
      id: ID,
      name: "a.jpg",
      parents: ["p1"],
    });
    expect(redis.set).toHaveBeenCalledWith(
      `drive:node:${ID}`,
      expect.objectContaining({ name: "a.jpg" }),
      { ex: LINEAGE_TTL_SECONDS },
    );
  });

  it("uses the cache without asking Drive", async () => {
    const get = vi.fn();
    const { redis, drive } = setup(get, { id: ID, name: "x", parents: [] });
    expect((await getDriveNode(ID, { drive, redis }))?.name).toBe("x");
    expect(get).not.toHaveBeenCalled();
  });

  it("returns null for trashed, 404 and permission errors", async () => {
    for (const get of [
      () => Promise.resolve({ data: { id: ID, name: "a", trashed: true } }),
      () => Promise.reject({ code: 404 }),
      () => Promise.reject({ code: 403 }),
    ]) {
      const { redis, drive } = setup(get);
      expect(await getDriveNode(ID, { drive, redis })).toBeNull();
    }
  });

  it("remembers 'missing' so repeated bad ids don't hit Drive", async () => {
    const get = vi.fn();
    const { redis, drive } = setup(get, { missing: true });
    expect(await getDriveNode(ID, { drive, redis })).toBeNull();
    expect(get).not.toHaveBeenCalled();
  });

  it("throws on transient failures rather than answering 'missing'", async () => {
    const { redis, drive } = setup(() => Promise.reject({ code: 503 }));
    await expect(getDriveNode(ID, { drive, redis })).rejects.toBeDefined();
    expect(redis.set).not.toHaveBeenCalled();
  });

  it("still works when Redis is down", async () => {
    const get = vi.fn().mockResolvedValue({ data: { id: ID, name: "a", parents: [] } });
    const { drive } = setup(get);
    const redis = {
      get: vi.fn().mockRejectedValue(new Error("down")),
      set: vi.fn().mockRejectedValue(new Error("down")),
    };
    expect((await getDriveNode(ID, { drive, redis }))?.name).toBe("a");
  });

  it("rejects malformed ids before any lookup", async () => {
    const { redis, drive } = setup(vi.fn());
    await expect(getDriveNode("x'; --", { drive, redis })).rejects.toThrow();
  });
});
