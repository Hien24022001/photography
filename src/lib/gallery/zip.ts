import { makeZip } from "client-zip";

import { openImage } from "@/lib/drive/image";

type Entry = { id: string; name: string };

/**
 * Names as they will appear inside the zip. Drive allows two files with the
 * same name, and slashes in a name: unpacked, the first would overwrite the
 * other and the second would create folders. Capitals don't make names
 * different on Windows or macOS.
 */
export function zipNames(names: string[]): string[] {
  const taken = new Set<string>();
  return names.map((raw) => {
    const name = raw.replace(/[/\\]/g, "_");
    const dot = name.lastIndexOf(".");
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : "";
    let unique = name;
    for (let n = 2; taken.has(unique.toLowerCase()); n++) {
      unique = `${stem} (${n})${extension}`;
    }
    taken.add(unique.toLowerCase());
    return unique;
  });
}

/**
 * A zip of these originals, built while it is being sent: photos are read from
 * Drive one at a time and nothing is saved. Callers must have already
 * authorized the user for every one of them, and pass at least one.
 *
 * The first photo is opened before this returns, so a Drive that is down fails
 * the request. A later failure breaks off the stream, which the browser reports
 * as a failed download, rather than leaving a photo out without saying so.
 */
export async function zipPhotos(
  photos: Entry[],
  open: typeof openImage = openImage,
): Promise<ReadableStream<Uint8Array>> {
  const names = zipNames(photos.map((photo) => photo.name));
  const first = await open(photos[0].id, "full");

  async function* files() {
    yield { name: names[0], input: first.body };
    for (let i = 1; i < photos.length; i++) {
      const image = await open(photos[i].id, "full");
      yield { name: names[i], input: image.body };
    }
  }

  // Stored, not compressed: photos are compressed already.
  return makeZip(files());
}
