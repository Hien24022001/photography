import type { Orientation } from "@/lib/drive/orientation";

/**
 * Tile heights in sixths of the column width, so they stay whole numbers:
 * horizontal is 3:2 (4/6 of the width), vertical is 2:3 (9/6).
 */
export const TILE_UNITS: Record<Orientation, number> = {
  horizontal: 4,
  vertical: 9,
};

export type Placement = {
  /** Column position from 0; fractional when a short row is centered. */
  column: number;
  /** Height of the tiles above, in sixths of the column width. */
  units: number;
  /** Number of tiles above, each followed by one gap. */
  above: number;
};

/**
 * Masonry layout: each photo, in order, goes to the shortest column (the
 * leftmost on a tie), so reading order stays roughly left to right. With fewer
 * photos than columns, they're centered.
 */
export function layoutMasonry(orientations: Orientation[], columns: number) {
  const heights = Array.from({ length: columns }, () => ({
    units: 0,
    above: 0,
  }));
  const offset = Math.max(0, columns - orientations.length) / 2;

  const items: Placement[] = orientations.map((orientation) => {
    let target = 0;
    heights.forEach((h, i) => {
      const best = heights[target];
      if (
        h.units < best.units ||
        (h.units === best.units && h.above < best.above)
      ) {
        target = i;
      }
    });
    const { units, above } = heights[target];
    heights[target] = {
      units: units + TILE_UNITS[orientation],
      above: above + 1,
    };
    return { column: target + offset, units, above };
  });

  return { items, columns: heights.filter((h) => h.above > 0) };
}
