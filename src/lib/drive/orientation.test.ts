import { describe, expect, it } from "vitest";

import { getOrientation } from "./orientation";

describe("getOrientation", () => {
  it("is vertical when taller than wide", () => {
    expect(getOrientation(400, 600)).toBe("vertical");
  });

  it("is horizontal when wider than tall", () => {
    expect(getOrientation(600, 400)).toBe("horizontal");
  });

  it("treats square as horizontal", () => {
    expect(getOrientation(500, 500)).toBe("horizontal");
  });

  it.each([
    [null, null],
    [undefined, undefined],
    [0, 0],
    [600, null],
    [null, 400],
    [-1, 400],
    [Number.NaN, 400],
  ])("falls back to horizontal for unknown size (%s, %s)", (w, h) => {
    expect(getOrientation(w, h)).toBe("horizontal");
  });

  describe("rotation", () => {
    it.each([0, null, undefined, 2])(
      "keeps stored orientation for rotation %s",
      (r) => {
        expect(getOrientation(600, 400, r)).toBe("horizontal");
        expect(getOrientation(400, 600, r)).toBe("vertical");
      },
    );

    it.each([1, 3])("swaps width and height for rotation %s", (r) => {
      // Stored landscape, displayed portrait (typical phone photo).
      expect(getOrientation(600, 400, r)).toBe("vertical");
      expect(getOrientation(400, 600, r)).toBe("horizontal");
    });
  });
});
