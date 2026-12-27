import { describe, expect, it } from "vitest";

import { matchEdits } from "./match";

const file = (id: string, name: string) => ({ id, name });

const match = (originals: string[], edit: string) =>
  matchEdits(
    originals.map((name, i) => file(`o${i}`, name)),
    [file("e", edit)],
  ).get("e");

describe("matchEdits", () => {
  it("pairs an edit with the original of the same name", () => {
    expect(match(["a.jpg", "b.jpg"], "b.jpg")).toEqual({
      originalId: "o1",
      mismatch: null,
    });
  });

  it("ignores capitals and how accents are stored", () => {
    expect(match(["IMG_1.JPG"], "img_1.jpg")?.originalId).toBe("o0");
    expect(match(["Zoe\u0301.jpg"], "Zo\u00e9.jpg")?.originalId).toBe("o0");
  });

  it("ignores the extension", () => {
    expect(match(["a.jpg"], "a.png")?.originalId).toBe("o0");
    expect(match(["a.HEIC"], "a.jpeg")?.originalId).toBe("o0");
    expect(match(["a"], "a.jpg")?.originalId).toBe("o0");
  });

  it("drops only the last extension", () => {
    expect(match(["shoot.1.jpg"], "shoot.1.png")?.originalId).toBe("o0");
    expect(match(["shoot.1.jpg"], "shoot.2.jpg")?.originalId).toBeNull();
  });

  it("flags a renamed edit", () => {
    expect(match(["a.jpg"], "a-edit.jpg")).toEqual({
      originalId: null,
      mismatch: "no-original",
    });
  });

  it("does not guess between originals with the same name", () => {
    expect(match(["a.jpg", "a.png"], "a.jpg")).toEqual({
      originalId: null,
      mismatch: "several-originals",
    });
  });

  it("answers for every edit, even two of the same original", () => {
    const result = matchEdits(
      [file("o", "a.jpg")],
      [file("e1", "a.jpg"), file("e2", "a.jpg")],
    );
    expect([...result.values()].map((m) => m.originalId)).toEqual(["o", "o"]);
  });
});
