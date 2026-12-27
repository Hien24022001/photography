import { describe, expect, it } from "vitest";

import { layoutMasonry } from "./masonry";

const h = "horizontal" as const;
const v = "vertical" as const;

describe("layoutMasonry", () => {
  it("fills the first row left to right", () => {
    const { items } = layoutMasonry([h, v, h], 3);
    expect(items.map((i) => i.column)).toEqual([0, 1, 2]);
    expect(items.every((i) => i.units === 0 && i.above === 0)).toBe(true);
  });

  it("puts the next photo under the shortest column", () => {
    const { items } = layoutMasonry([v, h, v, h], 3);
    expect(items[3]).toEqual({ column: 1, units: 4, above: 1 });
  });

  it("starts on the left when there are fewer photos than columns", () => {
    const { items, columns } = layoutMasonry([h, v], 4);
    expect(items.map((i) => i.column)).toEqual([0, 1]);
    expect(columns).toHaveLength(2);
  });

  it("handles an empty folder", () => {
    expect(layoutMasonry([], 3)).toEqual({ items: [], columns: [] });
  });
});
