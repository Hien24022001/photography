import type { CSSProperties, ReactNode } from "react";

import type { Orientation } from "@/lib/drive/orientation";
import { layoutMasonry } from "@/lib/gallery/masonry";

// Must match the breakpoints for .masonry in globals.css.
const COLUMN_COUNTS = [2, 3, 4];

/**
 * A masonry grid positioned entirely by CSS from values worked out here, for
 * each column count. Space is reserved before any photo loads.
 */
export function Masonry({
  tiles,
}: {
  tiles: { key: string; orientation: Orientation; content: ReactNode }[];
}) {
  const orientations = tiles.map((t) => t.orientation);
  const layouts = COLUMN_COUNTS.map((n) => ({
    n,
    ...layoutMasonry(orientations, n),
  }));

  // The list is as tall as its tallest column.
  const listStyle = Object.fromEntries(
    layouts.map(({ n, columns }) => [
      `--h${n}`,
      `max(0px, ${columns
        .map(
          (c) =>
            `calc(var(--col) * ${c.units} / 6 + var(--gap) * ${c.above - 1})`,
        )
        .join(", ") || "0px"})`,
    ]),
  ) as CSSProperties;

  return (
    <div className="masonry">
      <ul style={listStyle}>
        {tiles.map((tile, i) => (
          <li
            key={tile.key}
            className={
              tile.orientation === "vertical" ? "aspect-[2/3]" : "aspect-[3/2]"
            }
            style={
              Object.fromEntries(
                layouts.flatMap(({ n, items }) => [
                  [`--c${n}`, items[i].column],
                  [`--u${n}`, items[i].units],
                  [`--a${n}`, items[i].above],
                ]),
              ) as CSSProperties
            }
          >
            {tile.content}
          </li>
        ))}
      </ul>
    </div>
  );
}
