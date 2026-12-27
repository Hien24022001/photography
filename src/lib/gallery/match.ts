type Named = { id: string; name: string };

/** Why an edit has no original to compare with. */
export type Mismatch = "no-original" | "several-originals";

export type Match =
  | { originalId: string; mismatch: null }
  | { originalId: null; mismatch: Mismatch };

// The extension, capitals and the two ways of storing accented letters (Macs
// differ from other computers) don't make it a different photo.
const key = (name: string) =>
  name
    .normalize("NFC")
    .toLowerCase()
    .replace(/(?<=.)\.[a-z0-9]+$/, "");

/**
 * Pairs each edit with the original that has the same filename, extension
 * aside, by edit id. An edit is never guessed: with no such original, or more
 * than one (such as a.jpg and a.png), it is left unmatched.
 */
export function matchEdits(
  originals: Named[],
  edits: Named[],
): Map<string, Match> {
  const byName = new Map<string, string[]>();
  for (const { id, name } of originals) {
    byName.set(key(name), [...(byName.get(key(name)) ?? []), id]);
  }

  return new Map(
    edits.map((edit): [string, Match] => {
      const [first, ...others] = byName.get(key(edit.name)) ?? [];
      if (!first) {
        return [edit.id, { originalId: null, mismatch: "no-original" }];
      }
      if (others.length > 0) {
        return [edit.id, { originalId: null, mismatch: "several-originals" }];
      }
      return [edit.id, { originalId: first, mismatch: null }];
    }),
  );
}
