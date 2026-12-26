import { describe, expect, it } from "vitest";

import { FIT, clampView, zoomAt } from "./zoom";

const stage = { width: 1000, height: 800 };
const image = { width: 2000, height: 1000 }; // fits as 1000 x 500

describe("clampView", () => {
  it("never shrinks below fitted or grows past the maximum", () => {
    expect(clampView({ scale: 0.2, x: 50, y: 50 }, stage, image, 4)).toEqual(
      FIT,
    );
    expect(clampView({ scale: 9, x: 0, y: 0 }, stage, image, 4).scale).toBe(4);
  });

  it("stops dragging at the photo's edges", () => {
    // At 2x the photo is 2000 x 1000 on a 1000 x 800 stage.
    expect(clampView({ scale: 2, x: 900, y: -900 }, stage, image, 4)).toEqual({
      scale: 2,
      x: 500,
      y: -100,
    });
  });

  it("keeps a side centered while the photo is narrower than the stage", () => {
    expect(clampView({ scale: 1.2, x: 0, y: 70 }, stage, image, 4).y).toBe(0);
  });
});

describe("zoomAt", () => {
  it("keeps the spot under the pointer still", () => {
    const view = zoomAt(FIT, 3, { x: 100, y: -50 });
    // The photo point that was under the pointer is still there.
    expect(view.x + 100 * view.scale).toBe(100);
    expect(view.y + -50 * view.scale).toBe(-50);
  });
});
