/** How a photo is magnified and moved. `x`/`y` are screen pixels from centered. */
export type View = { scale: number; x: number; y: number };
export type Size = { width: number; height: number };

export const FIT: View = { scale: 1, x: 0, y: 0 };

/**
 * Keep the photo where it can be: never smaller than fitted, never larger than
 * `maxScale`, and never dragged so far that a gap opens beside it.
 */
export function clampView(
  view: View,
  stage: Size,
  image: Size,
  maxScale: number,
): View {
  const scale = Math.min(Math.max(view.scale, 1), maxScale);
  // The photo's size on screen when fitted inside the stage.
  const fit = Math.min(
    stage.width / image.width,
    stage.height / image.height,
  );
  const limit = (side: "width" | "height") =>
    Math.max(0, (image[side] * fit * scale - stage[side]) / 2);
  const within = (value: number, max: number) =>
    Math.min(Math.max(value, -max), max) || 0; // never -0

  return {
    scale,
    x: within(view.x, limit("width")),
    y: within(view.y, limit("height")),
  };
}

/**
 * Change the magnification while the spot under `point` (measured from the
 * stage's center) stays where it is.
 */
export function zoomAt(
  view: View,
  scale: number,
  point: { x: number; y: number },
): View {
  const ratio = scale / view.scale;
  return {
    scale,
    x: point.x - (point.x - view.x) * ratio,
    y: point.y - (point.y - view.y) * ratio,
  };
}
