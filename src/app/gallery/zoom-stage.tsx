"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useT } from "@/components/i18n/provider";
import {
  FIT,
  clampView,
  zoomAt,
  type Size,
  type View,
} from "@/lib/gallery/zoom";

export const controlClass =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-xl text-white ring-1 ring-white/15 backdrop-blur-md transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-40 disabled:hover:bg-white/10";

const STEP = 1.5;
const SWIPE_PX = 60;

type Point = { x: number; y: number };

/**
 * One photo that can be zoomed (wheel, pinch, double-click, buttons, + and -)
 * and dragged. While fitted, a sideways swipe moves to another photo.
 *
 * It opens on the screen-sized preview. The original is downloaded on the first
 * zoom and sharpens the picture in place when it arrives.
 */
export function ZoomStage({
  name,
  previewSrc,
  fullSrc,
  thumbSrc,
  onSwipe,
}: {
  name: string;
  previewSrc: string;
  fullSrc: string;
  thumbSrc: string;
  onSwipe: (by: 1 | -1) => void;
}) {
  const t = useT();
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(FIT);
  const [image, setImage] = useState<Size | null>(null);
  const [original, setOriginal] = useState<Size | null>(null);
  const [originalFailed, setOriginalFailed] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [wantsOriginal, setWantsOriginal] = useState(false);
  const [moving, setMoving] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const swipeStart = useRef<Point | null>(null);

  /** Apply a change to the view, kept within bounds. */
  const change = useCallback(
    (next: (view: View, center: Point) => View) => {
      const box = stage.current?.getBoundingClientRect();
      if (!box || !image) return;
      // As far as the original's own pixels, and at least 4x.
      const fit = Math.min(box.width / image.width, box.height / image.height);
      const actual = original ? original.width / (image.width * fit) : 0;
      const max = Math.min(Math.max(4, actual), 10);
      const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      setView((current) => clampView(next(current, center), box, image, max));
    },
    [image, original],
  );

  const zoomBy = useCallback(
    (factor: number, at?: Point) => {
      if (factor > 1) setWantsOriginal(true);
      change((v, c) =>
        zoomAt(v, Math.max(1, v.scale * factor), {
          x: at ? at.x - c.x : 0,
          y: at ? at.y - c.y : 0,
        }),
      );
    },
    [change],
  );

  // React's wheel listener is passive, so it couldn't stop a trackpad pinch
  // from zooming the whole page.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), {
        x: e.clientX,
        y: e.clientY,
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return; // the browser's own zoom
      if (e.key === "+" || e.key === "=") zoomBy(STEP);
      else if (e.key === "-") zoomBy(1 / STEP);
      else if (e.key === "0") setView(FIT);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoomBy]);

  function release(e: React.PointerEvent) {
    const start = swipeStart.current;
    pointers.current.delete(e.pointerId);
    swipeStart.current = null;
    if (pointers.current.size === 0) setMoving(false);
    if (!start || view.scale > 1 || e.type === "pointercancel") return;
    const dx = e.clientX - start.x;
    if (
      Math.abs(dx) > SWIPE_PX &&
      Math.abs(dx) > Math.abs(e.clientY - start.y)
    ) {
      onSwipe(dx < 0 ? 1 : -1);
    }
  }

  if (previewFailed) {
    // Most likely the signed link expired while the page was left open.
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-sm text-white/80">
        <p>{t.viewer.loadFailed}</p>
        <button
          type="button"
          className="cursor-pointer rounded-full bg-white px-5 py-2 font-semibold text-slate-900"
          onClick={() => window.location.reload()}
        >
          {t.reload}
        </button>
      </div>
    );
  }

  const zoomed = view.scale > 1;
  const status = !image
    ? t.viewer.loading
    : originalFailed
      ? t.viewer.noFull
      : zoomed && !original
        ? t.viewer.sharpening
        : null;
  const layerClass = "absolute inset-0 h-full w-full object-contain";

  return (
    <div className="relative h-full">
      <div
        ref={stage}
        onDoubleClick={(e) => {
          if (zoomed) setView(FIT);
          else zoomBy(2.5, { x: e.clientX, y: e.clientY });
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          swipeStart.current =
            pointers.current.size === 1 ? { x: e.clientX, y: e.clientY } : null;
          setMoving(true);
        }}
        onPointerMove={(e) => {
          const last = pointers.current.get(e.pointerId);
          if (!last) return;
          const now = { x: e.clientX, y: e.clientY };
          const other = [...pointers.current].find(
            ([id]) => id !== e.pointerId,
          )?.[1];
          pointers.current.set(e.pointerId, now);
          if (!other) {
            change((v) => ({
              ...v,
              x: v.x + now.x - last.x,
              y: v.y + now.y - last.y,
            }));
            return;
          }
          // Pinch: scale by how the fingers spread, move with their midpoint.
          const spread =
            Math.hypot(now.x - other.x, now.y - other.y) /
            (Math.hypot(last.x - other.x, last.y - other.y) || 1);
          zoomBy(spread, {
            x: (now.x + other.x) / 2,
            y: (now.y + other.y) / 2,
          });
          change((v) => ({
            ...v,
            x: v.x + (now.x - last.x) / 2,
            y: v.y + (now.y - last.y) / 2,
          }));
        }}
        onPointerUp={release}
        onPointerCancel={release}
        className={`absolute inset-0 touch-none select-none overflow-hidden ${
          zoomed
            ? moving
              ? "cursor-grabbing"
              : "cursor-grab"
            : "cursor-zoom-in"
        }`}
      >
        <div
          className={`absolute inset-0 motion-safe:animate-viewer-in ${
            moving ? "" : "transition-transform duration-200 ease-out"
          }`}
          style={{
            translate: `${view.x}px ${view.y}px`,
            scale: String(view.scale),
          }}
        >
          {!image && (
            // The thumbnail, already loaded by the grid, stands in.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbSrc}
              alt=""
              draggable={false}
              className={`${layerClass} blur-md`}
            />
          )}
          {/* Plain imgs: the signed URLs need this browser's session cookie,
              which the next/image optimizer would not send. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewSrc}
            alt={name}
            draggable={false}
            onLoad={(e) =>
              setImage({
                width: e.currentTarget.naturalWidth,
                height: e.currentTarget.naturalHeight,
              })
            }
            onError={() => setPreviewFailed(true)}
            className={`${layerClass} ${image ? "" : "opacity-0"}`}
          />
          {wantsOriginal && !originalFailed && (
            // Laid exactly over the preview, so nothing moves when it arrives.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fullSrc}
              alt=""
              draggable={false}
              onLoad={(e) =>
                setOriginal({
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                })
              }
              onError={() => setOriginalFailed(true)}
              className={`${layerClass} ${original ? "" : "opacity-0"}`}
            />
          )}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center gap-2">
        {status && (
          <p
            role="status"
            className="rounded-full bg-slate-950/70 px-4 py-1.5 text-xs backdrop-blur-md"
          >
            {status}
          </p>
        )}
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-slate-950/60 p-1 ring-1 ring-white/15 backdrop-blur-md">
          <button
            type="button"
            aria-label={t.viewer.zoomOut}
            disabled={!zoomed}
            onClick={() => zoomBy(1 / STEP)}
            className={controlClass}
          >
            −
          </button>
          <button
            type="button"
            aria-label={t.viewer.fitScreen}
            onClick={() => setView(FIT)}
            className="w-16 cursor-pointer text-center text-xs font-semibold tabular-nums"
          >
            {zoomed ? `${Math.round(view.scale * 100)}%` : t.viewer.fit}
          </button>
          <button
            type="button"
            aria-label={t.viewer.zoomIn}
            onClick={() => zoomBy(STEP)}
            className={controlClass}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}
