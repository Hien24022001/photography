import type { drive_v3 } from "@googleapis/drive";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type * as CacheModule from "./cache";

let listFolderImagesCached: typeof CacheModule.listFolderImagesCached;
let LISTING_TTL_SECONDS: number;
let listingKey: typeof CacheModule.listingKey;

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost/db");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  ({ listFolderImagesCached, LISTING_TTL_SECONDS, listingKey } = await import(
    "./cache"
  ));
});

const FOLDER = "1AbCdEfGhIjKlMnOpQrStUv";

function fakeDrive() {
  const list = vi.fn().mockResolvedValue({
    data: {
      files: [
        {
          id: "a",
          name: "a.jpg",
          imageMediaMetadata: { width: 400, height: 600 },
        },
      ],
    },
  });
  return { drive: { files: { list } } as unknown as drive_v3.Drive, list };
}

const listing = [
  { id: "a", name: "a.jpg", width: 400, height: 600, orientation: "vertical" },
];

function fakeRedis(initial?: unknown) {
  return {
    get: vi.fn().mockResolvedValue(initial ?? null),
    set: vi.fn().mockResolvedValue("OK"),
  };
}

let d: ReturnType<typeof fakeDrive>;
beforeEach(() => {
  d = fakeDrive();
});

describe("listFolderImagesCached", () => {
  it("returns the cached listing without calling Drive", async () => {
    const redis = fakeRedis([{ ...listing[0], id: "cached" }]);
    const result = await listFolderImagesCached(FOLDER, { drive: d.drive, redis });
    expect(result[0].id).toBe("cached");
    expect(d.list).not.toHaveBeenCalled();
    expect(redis.get).toHaveBeenCalledWith(listingKey(FOLDER));
  });

  it("on a miss, lists Drive and stores the result with a TTL", async () => {
    const redis = fakeRedis();
    const result = await listFolderImagesCached(FOLDER, { drive: d.drive, redis });
    expect(result).toEqual(listing);
    expect(d.list).toHaveBeenCalledTimes(1);
    expect(redis.set).toHaveBeenCalledWith(listingKey(FOLDER), listing, {
      ex: LISTING_TTL_SECONDS,
    });
  });

  it("caches an empty folder (an empty array is a valid hit)", async () => {
    const redis = fakeRedis([]);
    expect(
      await listFolderImagesCached(FOLDER, { drive: d.drive, redis }),
    ).toEqual([]);
    expect(d.list).not.toHaveBeenCalled();
  });

  it("ignores a malformed cache entry and refetches", async () => {
    const redis = fakeRedis("garbage");
    const result = await listFolderImagesCached(FOLDER, { drive: d.drive, redis });
    expect(result).toEqual(listing);
    expect(d.list).toHaveBeenCalledTimes(1);
  });

  it("still returns the listing when Redis reads fail", async () => {
    const redis = fakeRedis();
    redis.get.mockRejectedValue(new Error("redis down"));
    expect(
      await listFolderImagesCached(FOLDER, { drive: d.drive, redis }),
    ).toEqual(listing);
  });

  it("still returns the listing when Redis writes fail", async () => {
    const redis = fakeRedis();
    redis.set.mockRejectedValue(new Error("redis down"));
    expect(
      await listFolderImagesCached(FOLDER, { drive: d.drive, redis }),
    ).toEqual(listing);
  });

  it("does not cache Drive failures", async () => {
    const redis = fakeRedis();
    d.list.mockRejectedValue(new Error("drive down"));
    await expect(
      listFolderImagesCached(FOLDER, { drive: d.drive, redis }),
    ).rejects.toThrow("drive down");
    expect(redis.set).not.toHaveBeenCalled();
  });

  it("rejects an invalid id before touching Redis or Drive", async () => {
    const redis = fakeRedis();
    await expect(
      listFolderImagesCached("bad id", { drive: d.drive, redis }),
    ).rejects.toThrow("Invalid Drive folder id");
    expect(redis.get).not.toHaveBeenCalled();
    expect(d.list).not.toHaveBeenCalled();
  });

  it("keeps different folders separate", () => {
    expect(listingKey("folderAAAAAA")).not.toBe(listingKey("folderBBBBBB"));
  });
});
