import type { drive_v3 } from "@googleapis/drive";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type * as ListModule from "./list";

let listFolderImages: typeof ListModule.listFolderImages;

beforeAll(async () => {
  // list.ts pulls in client.ts, which validates env at load time.
  vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost/db");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  ({ listFolderImages } = await import("./list"));
});

const FOLDER = "1AbCdEfGhIjKlMnOpQrStUv";

function fakeDrive(pages: drive_v3.Schema$FileList[]) {
  const list = vi.fn();
  pages.forEach((data) => list.mockResolvedValueOnce({ data }));
  return { drive: { files: { list } } as unknown as drive_v3.Drive, list };
}

describe("listFolderImages", () => {
  it("maps files to id, name, width, height", async () => {
    const { drive } = fakeDrive([
      {
        files: [
          { id: "a", name: "a.jpg", imageMediaMetadata: { width: 400, height: 600 } },
        ],
      },
    ]);
    expect(await listFolderImages(FOLDER, drive)).toEqual([
      { id: "a", name: "a.jpg", width: 400, height: 600, orientation: "vertical" },
    ]);
  });

  it("accounts for EXIF rotation when deriving orientation", async () => {
    const { drive } = fakeDrive([
      {
        files: [
          {
            id: "a",
            name: "a.jpg",
            imageMediaMetadata: { width: 600, height: 400, rotation: 1 },
          },
        ],
      },
    ]);
    const [img] = await listFolderImages(FOLDER, drive);
    // Stored size is unchanged; only orientation reflects the rotation.
    expect(img).toMatchObject({ width: 600, height: 400, orientation: "vertical" });
  });

  it("uses null when Drive has no dimensions yet", async () => {
    const { drive } = fakeDrive([{ files: [{ id: "a", name: "a.jpg" }] }]);
    expect(await listFolderImages(FOLDER, drive)).toEqual([
      { id: "a", name: "a.jpg", width: null, height: null, orientation: "horizontal" },
    ]);
  });

  it("follows pagination until no next page token", async () => {
    const { drive, list } = fakeDrive([
      { files: [{ id: "a", name: "a.jpg" }], nextPageToken: "t2" },
      { files: [{ id: "b", name: "b.jpg" }] },
    ]);
    const result = await listFolderImages(FOLDER, drive);
    expect(result.map((r) => r.id)).toEqual(["a", "b"]);
    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls[1][0].pageToken).toBe("t2");
  });

  it("queries only images in that folder, excluding trash", async () => {
    const { drive, list } = fakeDrive([{ files: [] }]);
    await listFolderImages(FOLDER, drive);
    const q: string = list.mock.calls[0][0].q;
    expect(q).toContain(`'${FOLDER}' in parents`);
    expect(q).toContain("trashed = false");
    expect(q).toContain("mimeType contains 'image/'");
  });

  it("retries a transient Drive error, then returns the listing", async () => {
    vi.useFakeTimers();
    try {
      const { drive, list } = fakeDrive([]);
      list
        .mockRejectedValueOnce({ code: 503 })
        .mockResolvedValueOnce({ data: { files: [{ id: "a", name: "a.jpg" }] } });
      const pending = listFolderImages(FOLDER, drive);
      await vi.runAllTimersAsync();
      expect((await pending).map((i) => i.id)).toEqual(["a"]);
      expect(list).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not retry a permanent error", async () => {
    const { drive, list } = fakeDrive([]);
    list.mockRejectedValue({ code: 404 });
    await expect(listFolderImages(FOLDER, drive)).rejects.toEqual({ code: 404 });
    expect(list).toHaveBeenCalledTimes(1);
  });

  it("returns an empty list for an empty folder", async () => {
    const { drive } = fakeDrive([{}]);
    expect(await listFolderImages(FOLDER, drive)).toEqual([]);
  });

  it.each(["", "short", "x' or name contains 'a", "../etc/passwd-0000"])(
    "rejects invalid folder id %j without calling Drive",
    async (id) => {
      const { drive, list } = fakeDrive([]);
      await expect(listFolderImages(id, drive)).rejects.toThrow("Invalid Drive folder id");
      expect(list).not.toHaveBeenCalled();
    },
  );
});
