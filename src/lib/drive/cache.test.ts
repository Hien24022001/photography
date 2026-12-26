import type { drive_v3 } from "@googleapis/drive";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type * as CacheModule from "./cache";

let listFolderImagesCached: typeof CacheModule.listFolderImagesCached;
let LISTING_TTL_SECONDS: number;
let listingKey: typeof CacheModule.listingKey;
let staleListingKey: typeof CacheModule.staleListingKey;
let STALE_TTL_SECONDS: number;

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost/db");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  ({
    listFolderImagesCached,
    LISTING_TTL_SECONDS,
    listingKey,
    staleListingKey,
    STALE_TTL_SECONDS,
  } = await import("./cache"));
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

function fakeRedis(initial?: unknown, stale?: unknown) {
  return {
    get: vi.fn(async (key: string): Promise<never> =>
      (key.startsWith("drive:list:stale:")
        ? (stale ?? null)
        : (initial ?? null)) as never,
    ),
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

  it("also stores a long-lived copy for outages", async () => {
    const redis = fakeRedis();
    await listFolderImagesCached(FOLDER, { drive: d.drive, redis });
    expect(redis.set).toHaveBeenCalledWith(staleListingKey(FOLDER), listing, {
      ex: STALE_TTL_SECONDS,
    });
    expect(STALE_TTL_SECONDS).toBeGreaterThan(LISTING_TTL_SECONDS);
  });

  describe("when Drive is failing", () => {
    const fail = (e: unknown) => d.list.mockRejectedValue(e);
    const staleCopy = [{ ...listing[0], id: "stale" }];

    // Drive errors are retried first; fake timers skip the backoff waits.
    async function run(redis: ReturnType<typeof fakeRedis>) {
      vi.useFakeTimers();
      try {
        const p = listFolderImagesCached(FOLDER, { drive: d.drive, redis }).then(
          (value) => ({ value }),
          (error) => ({ error }),
        );
        await vi.runAllTimersAsync();
        return await p;
      } finally {
        vi.useRealTimers();
      }
    }

    beforeEach(() => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
    });

    it("serves the last known listing after retries are exhausted", async () => {
      fail({ code: 503 });
      const redis = fakeRedis(null, staleCopy);
      expect(await run(redis)).toEqual({ value: staleCopy });
      expect(d.list).toHaveBeenCalledTimes(3);
    });

    it("throws the Drive error when there is no stale copy", async () => {
      const err = { code: 503 };
      fail(err);
      expect(await run(fakeRedis())).toEqual({ error: err });
    });

    it("throws when the stale copy cannot be read either", async () => {
      const err = { code: 503 };
      fail(err);
      const redis = fakeRedis(null, staleCopy);
      redis.get.mockRejectedValue(new Error("redis down"));
      expect(await run(redis)).toEqual({ error: err });
    });

    it.each([
      ["folder gone or unshared (404)", { code: 404 }],
      ["permission removed (403)", { code: 403 }],
      ["bad request (400)", { code: 400 }],
    ])("does not serve stale data for a permanent error: %s", async (_n, err) => {
      fail(err);
      const redis = fakeRedis(null, staleCopy);
      expect(await run(redis)).toEqual({ error: err });
      expect(d.list).toHaveBeenCalledTimes(1); // and no retries either
    });

    it("does not log the error body", async () => {
      fail({ code: 503, message: "secret details" });
      await run(fakeRedis(null, staleCopy));
      const logged = JSON.stringify(vi.mocked(console.warn).mock.calls);
      expect(logged).not.toContain("secret");
    });
  });

  it("keeps different folders separate", () => {
    expect(listingKey("folderAAAAAA")).not.toBe(listingKey("folderBBBBBB"));
  });
});

describe("getFolderSummaryCached", () => {
  it("asks Drive for ids only, and caches the count and first photo", async () => {
    const { getFolderSummaryCached, summaryKey } = await import("./cache");
    const redis = fakeRedis();
    const result = await getFolderSummaryCached(FOLDER, {
      drive: d.drive,
      redis,
    });
    expect(result).toEqual({ count: 1, firstId: "a" });
    expect(d.list).toHaveBeenCalledWith(
      expect.objectContaining({ fields: "nextPageToken, files(id)" }),
    );
    expect(redis.set).toHaveBeenCalledWith(summaryKey(FOLDER), result, {
      ex: LISTING_TTL_SECONDS,
    });
  });

  it("returns the cached summary without calling Drive", async () => {
    const { getFolderSummaryCached } = await import("./cache");
    const redis = fakeRedis({ count: 7, firstId: "x" });
    expect(
      await getFolderSummaryCached(FOLDER, { drive: d.drive, redis }),
    ).toEqual({ count: 7, firstId: "x" });
    expect(d.list).not.toHaveBeenCalled();
  });
});

