export type Orientation = "vertical" | "horizontal";

/**
 * Orientation of an image as a viewer sees it, from Drive's stored pixel size.
 *
 * - `rotation` is Drive's EXIF rotation in 90° clockwise steps (0-3). Odd
 *   values mean the stored width/height are swapped relative to what's shown.
 * - Square images count as horizontal.
 * - Unknown/invalid dimensions (Drive hasn't computed them yet) fall back to
 *   horizontal, the common case, so the grid still has a slot to render.
 */
export function getOrientation(
  width: number | null | undefined,
  height: number | null | undefined,
  rotation: number | null | undefined = 0,
): Orientation {
  if (
    !width ||
    !height ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 0 ||
    height < 0
  ) {
    return "horizontal";
  }
  const swapped = rotation === 1 || rotation === 3;
  const w = swapped ? height : width;
  const h = swapped ? width : height;
  return h > w ? "vertical" : "horizontal";
}
