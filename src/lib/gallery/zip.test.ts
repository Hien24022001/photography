import { beforeAll, describe, expect, it, vi } from "vitest";

import type * as ZipModule from "./zip";

vi.mock("@/lib/drive/image", () => ({ openImage: vi.fn() }));

let zipNames: typeof ZipModule.zipNames;
let zipPhotos: typeof ZipModule.zipPhotos;

beforeAll(async () => {
  ({ zipNames, zipPhotos } = await import("./zip"));
});

const photos = [
  { id: "a", name: "IMG_1.jpg" },
  { id: "b", name: "IMG_2.jpg" },
];

const image = (text: string) => ({
  body: new Response(text).body!,
  contentType: "image/jpeg",
});

describe("zipNames", () => {
  it("numbers repeated names, ignoring capitals", () => {
    expect(zipNames(["a.jpg", "A.jpg", "a (2).jpg", "a.jpg"])).toEqual([
      "a.jpg",
      "A (2).jpg",
      "a (2) (2).jpg",
      "a (3).jpg",
    ]);
  });

  it("keeps a name from creating folders", () => {
    expect(zipNames(["../x/y.jpg", "a\\b"])).toEqual([".._x_y.jpg", "a_b"]);
  });
});

describe("zipPhotos", () => {
  it("puts every original in the zip, opening them one at a time", async () => {
    const open = vi.fn(async (id: string) => image(`bytes-of-${id}`));
    const stream = await zipPhotos(photos, open);
    expect(open).toHaveBeenCalledTimes(1);
    const zip = Buffer.from(await new Response(stream).arrayBuffer());
    expect(open.mock.calls).toEqual([
      ["a", "full"],
      ["b", "full"],
    ]);
    // Stored uncompressed, so names and contents can be read directly.
    for (const part of ["IMG_1.jpg", "bytes-of-a", "IMG_2.jpg", "bytes-of-b"]) {
      expect(zip.includes(part)).toBe(true);
    }
  });

  it("fails up front when the first photo can't be opened", async () => {
    const open = vi.fn(async () => {
      throw new Error("down");
    });
    await expect(zipPhotos(photos, open)).rejects.toThrow("down");
  });

  it("breaks off the download rather than leave a photo out", async () => {
    const open = vi.fn(async (id: string) => {
      if (id === "b") throw new Error("gone");
      return image("x");
    });
    const stream = await zipPhotos(photos, open);
    await expect(new Response(stream).arrayBuffer()).rejects.toThrow("gone");
  });
});
