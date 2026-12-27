import { Readable } from "node:stream";

import type { drive_v3 } from "@googleapis/drive";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type * as ImageModule from "./image";

// What an earlier folder listing saved. Empty unless a test fills it.
const saved = vi.hoisted(() => new Map<string, unknown>());
vi.mock("@/lib/redis", () => ({
  redis: { get: async (key: string) => saved.get(key) ?? null },
}));

let openImage: typeof ImageModule.openImage;
let sizedThumbnailUrl: typeof ImageModule.sizedThumbnailUrl;
let ImageNotFoundError: typeof ImageModule.ImageNotFoundError;

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost/db");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
  ({ openImage, sizedThumbnailUrl, ImageNotFoundError } = await import(
    "./image"
  ));
});

const ID = "1AbCdEfGhIjKlMnOpQrStUv";

function fakeDrive(opts: {
  meta?: drive_v3.Schema$File;
  metaError?: unknown;
  mediaError?: unknown;
}) {
  const get = vi.fn(async (params: { alt?: string }) => {
    if (params.alt === "media") {
      if (opts.mediaError) throw opts.mediaError;
      return {
        data: Readable.from([Buffer.from("full-bytes")]),
        headers: { "content-length": "10" },
      };
    }
    if (opts.metaError) throw opts.metaError;
    return { data: opts.meta ?? {} };
  });
  return { drive: { files: { get } } as unknown as drive_v3.Drive, get };
}

async function text(stream: ReadableStream<Uint8Array>) {
  return new Response(stream).text();
}

describe("sizedThumbnailUrl", () => {
  it.each([
    ["https://lh3.googleusercontent.com/abc=s220", "=s480"],
    ["https://lh3.googleusercontent.com/abc=s220-c", "=s480"],
  ])("rewrites the size of %s", (url, expected) => {
    expect(sizedThumbnailUrl(url)).toMatch(new RegExp(`${expected}$`));
  });
});

describe("openImage", () => {
  beforeEach(() => saved.clear());

  it("uses details saved by the folder listing without asking Drive", async () => {
    saved.set(`drive:meta:${ID}`, {
      mimeType: "image/jpeg",
      thumbnailLink: "https://lh3.googleusercontent.com/s=s220",
    });
    const { drive, get } = fakeDrive({});
    const fetchImpl = vi.fn(
      async () =>
        new Response("saved-bytes", {
          headers: { "content-type": "image/jpeg" },
        }),
    );
    const img = await openImage(ID, "thumb", drive, fetchImpl as typeof fetch);
    expect(await text(img.body)).toBe("saved-bytes");
    expect(get).not.toHaveBeenCalled();
  });

  it("asks Drive again when the saved link no longer works", async () => {
    saved.set(`drive:meta:${ID}`, {
      mimeType: "image/jpeg",
      thumbnailLink: "https://lh3.googleusercontent.com/old=s220",
    });
    const { drive, get } = fakeDrive({ meta: { mimeType: "image/jpeg" } });
    const fetchImpl = vi.fn(async () => new Response("gone", { status: 404 }));
    const img = await openImage(ID, "thumb", drive, fetchImpl as typeof fetch);
    expect(await text(img.body)).toBe("full-bytes");
    expect(get).toHaveBeenCalled();
  });

  it("asks Drive for a larger copy for the cover size", async () => {
    const { drive } = fakeDrive({
      meta: {
        mimeType: "image/jpeg",
        thumbnailLink: "https://lh3.googleusercontent.com/t=s220",
      },
    });
    const fetchImpl = vi.fn(
      async () =>
        new Response("cover-bytes", {
          headers: { "content-type": "image/jpeg" },
        }),
    );
    await openImage(ID, "cover", drive, fetchImpl as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://lh3.googleusercontent.com/t=s2048",
    );
  });

  it("streams the original for full size", async () => {
    const { drive } = fakeDrive({
      meta: { mimeType: "image/jpeg", name: "IMG_1.jpg" },
    });
    const img = await openImage(ID, "full", drive);
    expect(img.contentType).toBe("image/jpeg");
    expect(img.name).toBe("IMG_1.jpg");
    expect(await text(img.body)).toBe("full-bytes");
  });

  it("streams a Drive thumbnail for thumb size", async () => {
    const { drive } = fakeDrive({
      meta: {
        mimeType: "image/jpeg",
        thumbnailLink: "https://lh3.googleusercontent.com/t=s220",
      },
    });
    const fetchImpl = vi.fn(
      async () =>
        new Response("thumb-bytes", { headers: { "content-type": "image/jpeg" } }),
    );
    const img = await openImage(ID, "thumb", drive, fetchImpl as typeof fetch);
    expect(await text(img.body)).toBe("thumb-bytes");
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://lh3.googleusercontent.com/t=s480",
    );
  });

  it("falls back to the original when there is no thumbnail yet", async () => {
    const { drive } = fakeDrive({ meta: { mimeType: "image/png" } });
    const fetchImpl = vi.fn();
    const img = await openImage(ID, "thumb", drive, fetchImpl as typeof fetch);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(await text(img.body)).toBe("full-bytes");
  });

  it("falls back to the original when the thumbnail fetch fails", async () => {
    const { drive } = fakeDrive({
      meta: { mimeType: "image/jpeg", thumbnailLink: "https://x.test/t=s220" },
    });
    const fetchImpl = vi.fn(async () => new Response("nope", { status: 500 }));
    const img = await openImage(ID, "thumb", drive, fetchImpl as typeof fetch);
    expect(await text(img.body)).toBe("full-bytes");
  });

  it.each([
    ["a non-image", { mimeType: "application/pdf" }],
    ["a folder", { mimeType: "application/vnd.google-apps.folder" }],
    ["a trashed image", { mimeType: "image/jpeg", trashed: true }],
  ])("refuses %s", async (_n, meta) => {
    const { drive, get } = fakeDrive({ meta });
    await expect(openImage(ID, "full", drive)).rejects.toBeInstanceOf(
      ImageNotFoundError,
    );
    expect(get).toHaveBeenCalledTimes(1); // never fetched the bytes
  });

  it.each([404, 403])("maps Drive %s to not found", async (code) => {
    const { drive } = fakeDrive({ metaError: { code } });
    await expect(openImage(ID, "full", drive)).rejects.toBeInstanceOf(
      ImageNotFoundError,
    );
  });

  it("does not mistake a rate-limit 403 for a missing file", async () => {
    vi.useFakeTimers();
    try {
      const err = { code: 403, errors: [{ reason: "userRateLimitExceeded" }] };
      const { drive, get } = fakeDrive({ metaError: err });
      const pending = openImage(ID, "full", drive).catch((e) => e);
      await vi.runAllTimersAsync();
      expect(await pending).toBe(err);
      expect(get).toHaveBeenCalledTimes(3); // retried before giving up
    } finally {
      vi.useRealTimers();
    }
  });

  it("rethrows other Drive errors", async () => {
    const boom = { code: 400 };
    const { drive } = fakeDrive({ metaError: boom });
    await expect(openImage(ID, "full", drive)).rejects.toBe(boom);
  });

  it("rejects malformed ids without calling Drive", async () => {
    const { drive, get } = fakeDrive({});
    await expect(openImage("../x", "full", drive)).rejects.toBeInstanceOf(
      ImageNotFoundError,
    );
    expect(get).not.toHaveBeenCalled();
  });
});
