import type { drive_v3 } from "@googleapis/drive";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type * as CacheModule from "./cache";
import type * as ListModule from "./list";

let cache: typeof CacheModule;
let list: typeof ListModule;

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost/db");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  cache = await import("./cache");
  list = await import("./list");
});

const SHOOT = "1ShootFolderAbCdEfGh";
const EDITED = "1EditedFolderAbCdEfG";
const EDITED_TOO = "1SecondEditedAbCdEfG";
const RAW = "1RawFolderAbCdEfGhIj";

const folder = (id: string, name: string) => ({ id, name, parents: [SHOOT] });

/** Answers by the folder named in the query. */
function fakeDrive(
  subfolders: { id: string; name: string }[],
  images: Record<string, string[]> = {},
) {
  const calls = vi.fn(async ({ q }: { q: string }) => {
    const parent = q.split("'")[1];
    const files = q.includes("mimeType = ")
      ? subfolders
      : (images[parent] ?? []).map((name) => ({ id: `id-${name}`, name }));
    return { data: { files } };
  });
  return { drive: { files: { list: calls } } as unknown as drive_v3.Drive, calls };
}

const names = (result: { name: string }[]) => result.map((i) => i.name);

describe("listEditedImages", () => {
  it("lists the images in the edited subfolder, and no other", async () => {
    const d = fakeDrive([folder(RAW, "raw"), folder(EDITED, "edited")], {
      [SHOOT]: ["original.jpg"],
      [RAW]: ["raw.jpg"],
      [EDITED]: ["a.jpg", "b.jpg"],
    });
    expect(names(await list.listEditedImages(SHOOT, d.drive))).toEqual([
      "a.jpg",
      "b.jpg",
    ]);
  });

  it("ignores capitals and merges several matching folders by name", async () => {
    const d = fakeDrive(
      [folder(EDITED, "Edited"), folder(EDITED_TOO, "EDITED")],
      { [EDITED]: ["c.jpg"], [EDITED_TOO]: ["a.jpg"] },
    );
    expect(names(await list.listEditedImages(SHOOT, d.drive))).toEqual([
      "a.jpg",
      "c.jpg",
    ]);
  });

  it("is empty when there is no edited subfolder", async () => {
    const d = fakeDrive([folder(RAW, "raw")]);
    expect(await list.listEditedImages(SHOOT, d.drive)).toEqual([]);
    expect(d.calls).toHaveBeenCalledTimes(1);
  });

  it("rejects an id that could alter the query", async () => {
    const d = fakeDrive([]);
    await expect(list.listEditedImages("x' or '1", d.drive)).rejects.toThrow();
    expect(d.calls).not.toHaveBeenCalled();
  });
});

describe("listEditedImagesCached", () => {
  it("stores the edits apart from the originals, with a TTL", async () => {
    const d = fakeDrive([folder(EDITED, "edited")], { [EDITED]: ["a.jpg"] });
    const redis = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue("OK"),
    };
    const result = await cache.listEditedImagesCached(SHOOT, {
      drive: d.drive,
      redis,
    });
    expect(names(result)).toEqual(["a.jpg"]);
    expect(redis.set).toHaveBeenCalledWith(cache.editedKey(SHOOT), result, {
      ex: cache.LISTING_TTL_SECONDS,
    });
    expect(redis.set).not.toHaveBeenCalledWith(
      cache.listingKey(SHOOT),
      expect.anything(),
      expect.anything(),
    );
  });
});
