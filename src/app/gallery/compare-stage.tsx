"use client";

import { useState } from "react";

import { useT } from "@/components/i18n/provider";

const KEY_STEP = 5;

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/**
 * The original and its edit laid over each other, split by a divider that can
 * be dragged, tapped to a spot, or moved with the arrow keys. Left of it is
 * the original, right of it the edit.
 */
export function CompareStage({
  name,
  beforeSrc,
  afterSrc,
}: {
  name: string;
  beforeSrc: string;
  afterSrc: string;
}) {
  const [split, setSplit] = useState(50);
  const [loaded, setLoaded] = useState({ before: false, after: false });
  const [failed, setFailed] = useState(false);
  const common = useT();
  const t = common.compare;

  function drag(e: React.PointerEvent) {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    setSplit(clamp(((e.clientX - left) / width) * 100));
  }

  if (failed) {
    // Most likely the signed link expired while the page was left open.
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-sm text-white/80">
        <p>{t.failed}</p>
        <button
          type="button"
          className="cursor-pointer rounded-full bg-white px-5 py-2 font-semibold text-slate-900"
          onClick={() => window.location.reload()}
        >
          {common.reload}
        </button>
      </div>
    );
  }

  // Each picture is cut to its own side, so that when the edit was cropped to
  // another shape, neither shows around the edges of the other.
  const layers = [
    {
      side: "before" as const,
      src: beforeSrc,
      alt: t.altOriginal(name),
      clip: `inset(0 ${100 - split}% 0 0)`,
    },
    {
      side: "after" as const,
      src: afterSrc,
      alt: t.altEdited(name),
      clip: `inset(0 0 0 ${split}%)`,
    },
  ];
  const labelClass =
    "pointer-events-none absolute top-3 rounded-full bg-slate-950/70 px-3 py-1 text-xs font-semibold backdrop-blur-md";

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={t.divider}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(split)}
      aria-valuetext={t.original(Math.round(split))}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
      }}
      onKeyDown={(e) => {
        const to = {
          ArrowLeft: split - KEY_STEP,
          ArrowRight: split + KEY_STEP,
          Home: 0,
          End: 100,
        }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        // Here the arrows move the divider, not on to another photo.
        e.stopPropagation();
        setSplit(clamp(to));
      }}
      className="relative h-full cursor-ew-resize touch-none select-none outline-none focus-visible:[&_[data-handle]]:outline-2"
    >
      {layers.map((layer) => (
        // A plain img: the signed URL needs this browser's session cookie.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={layer.side}
          src={layer.src}
          alt={layer.alt}
          draggable={false}
          onLoad={() => setLoaded((l) => ({ ...l, [layer.side]: true }))}
          onError={() => setFailed(true)}
          style={{ clipPath: layer.clip }}
          className="absolute inset-0 h-full w-full object-contain"
        />
      ))}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-lg"
        style={{ left: `${split}%` }}
      >
        <span
          data-handle
          className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg font-semibold text-slate-900 shadow-lg outline-offset-2 outline-indigo-400"
        >
          ↔
        </span>
      </div>
      <span className={`${labelClass} left-3`}>{t.before}</span>
      <span className={`${labelClass} right-3`}>{t.after}</span>
      {!(loaded.before && loaded.after) && (
        <p
          role="status"
          className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-slate-950/70 px-4 py-1.5 text-xs backdrop-blur-md"
        >
          {t.loading}
        </p>
      )}
    </div>
  );
}
