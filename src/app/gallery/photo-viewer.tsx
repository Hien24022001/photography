"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useT } from "@/components/i18n/provider";

import { CommentPanel } from "./comment-panel";
import { CompareStage } from "./compare-stage";
import { DownloadLink } from "./download-link";
import { ZoomStage, controlClass } from "./zoom-stage";

type Photo = {
  name: string;
  thumbSrc: string;
  /** Screen-sized copy: a fraction of the original's download. */
  previewSrc: string;
  /** The original file, fetched only to zoom in. */
  fullSrc: string;
  /** The original of an edited photo, to compare it with. */
  beforeSrc?: string;
  /** Drive file id of a photo that takes comments. */
  commentsFor?: string;
};

const OpenPhoto = createContext<(index: number) => void>(() => {});

/**
 * Full-screen view of one photo at a time. Wraps the grid, whose
 * <PhotoButton>s open it. A native modal dialog, so focus stays inside, Esc
 * closes it and focus returns to the photo that opened it.
 */
export function PhotoViewer({
  photos,
  photographer = false,
  children,
}: {
  photos: Photo[];
  photographer?: boolean;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const photo = index === null ? undefined : photos[index];
  // Stays on while stepping through photos, until the viewer is closed.
  const [comparing, setComparing] = useState(false);
  const [commenting, setCommenting] = useState(false);
  // Unsent text per photo, so stepping away or closing doesn't lose it.
  const [drafts] = useState(() => new Map<string, string>());
  const { viewer: t } = useT();

  function open(i: number) {
    setIndex(i);
    dialog.current?.showModal();
  }

  // Keep the current photo's thumbnail in view in the strip.
  const current = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = current.current;
    const strip = button?.closest("ul");
    if (!button || !strip) return;
    // Scroll the strip alone: scrollIntoView would also drag everything around
    // it sideways.
    const at = button.getBoundingClientRect();
    const frame = strip.getBoundingClientRect();
    strip.scrollLeft += at.left + at.width / 2 - (frame.left + frame.width / 2);
  }, [index]);

  // Back to the grid at the photo seen last, which may be far from the one that
  // was opened.
  const grid = useRef<HTMLDivElement>(null);
  function returnTo(i: number) {
    const tile = grid.current?.querySelector<HTMLElement>(
      `[data-photo="${i}"]`,
    );
    if (!tile) return;
    tile.focus({ preventScroll: true });
    const { top, bottom } = tile.getBoundingClientRect();
    // Leave the page alone if the whole photo is already on screen.
    if (top < 0 || bottom > window.innerHeight) {
      tile.scrollIntoView({ block: "center" });
    }
    // A ring that fades, to point it out.
    tile.animate(
      [
        { outline: "3px solid #6366f1", outlineOffset: "4px" },
        { outline: "3px solid transparent", outlineOffset: "4px" },
      ],
      { duration: 1400, easing: "ease-in" },
    );
  }

  function step(by: number) {
    setIndex((i) =>
      i === null ? i : (i + by + photos.length) % photos.length,
    );
  }

  // Fetch the neighbors' previews ahead of time, so stepping feels instant.
  useEffect(() => {
    if (index === null) return;
    for (const by of [1, -1]) {
      const next = photos[(index + by + photos.length) % photos.length];
      new Image().src = next.previewSrc;
    }
  }, [index, photos]);

  // Next.js keeps a page you've left mounted but hidden: close the dialog then
  // (e.g. the browser's Back button), or it would still be open on return.
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <OpenPhoto value={open}>
      <div ref={grid}>{children}</div>
      <dialog
        ref={dialog}
        aria-label={photo?.name ?? t.photo}
        onClose={() => {
          if (index !== null) returnTo(index);
          setIndex(null);
          setComparing(false);
          setCommenting(false);
        }}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          // The photo (which may have focus) is about to be replaced; keep
          // focus in the dialog so the next key press still arrives.
          dialog.current?.focus();
          step(e.key === "ArrowLeft" ? -1 : 1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-clip bg-slate-950 p-0 text-white outline-none backdrop:bg-slate-950 motion-safe:open:animate-fade-in"
      >
        {photo && (
          // Clipped, not hidden, so the oversized backdrop can't be scrolled to.
          <div className="relative flex h-full flex-col overflow-clip">
            {/* The photo's own colors, blurred, as the room around it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={photo.thumbSrc}
              src={photo.thumbSrc}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-3xl motion-safe:animate-fade-in"
            />
            <div className="relative flex items-center justify-between gap-4 p-3 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{photo.name}</p>
                <p className="text-xs tabular-nums text-white/60">
                  {t.position(index! + 1, photos.length)}
                </p>
              </div>
              {photo.beforeSrc && (
                <button
                  type="button"
                  aria-pressed={comparing}
                  className="h-11 shrink-0 cursor-pointer rounded-full bg-white/10 px-4 text-sm font-semibold ring-1 ring-white/15 backdrop-blur-md transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white aria-pressed:bg-white aria-pressed:text-slate-900"
                  onClick={() => setComparing((on) => !on)}
                >
                  {t.beforeAfter}
                </button>
              )}
              {photo.commentsFor && (
                <button
                  type="button"
                  aria-pressed={commenting}
                  className="h-11 shrink-0 cursor-pointer rounded-full bg-white/10 px-4 text-sm font-semibold ring-1 ring-white/15 backdrop-blur-md transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white aria-pressed:bg-white aria-pressed:text-slate-900"
                  onClick={() => setCommenting((on) => !on)}
                >
                  {t.comments}
                </button>
              )}
              <DownloadLink
                name={photo.name}
                fullSrc={photo.fullSrc}
                className={controlClass}
              />
              <button
                type="button"
                aria-label={t.close}
                className={controlClass}
                onClick={() => dialog.current?.close()}
              >
                ✕
              </button>
            </div>

            {/* Comments sit below the photo on a phone, beside it on wider
                screens. */}
            <div className="relative flex min-h-0 flex-1 flex-col sm:flex-row">
              <div className="relative min-h-0 min-w-0 flex-1">
                {/* Keyed, so loading, zoom and the divider start over for each
                    photo. */}
                {comparing && photo.beforeSrc ? (
                  <CompareStage
                    key={photo.previewSrc}
                    name={photo.name}
                    beforeSrc={photo.beforeSrc}
                    afterSrc={photo.previewSrc}
                  />
                ) : (
                  <ZoomStage
                    key={photo.fullSrc}
                    name={photo.name}
                    thumbSrc={photo.thumbSrc}
                    previewSrc={photo.previewSrc}
                    fullSrc={photo.fullSrc}
                    onSwipe={(by) => photos.length > 1 && step(by)}
                  />
                )}
                {photos.length > 1 &&
                  (
                    [
                      [-1, t.previous, "‹", "left-3"],
                      [1, t.next, "›", "right-3"],
                    ] as const
                  ).map(([by, label, arrow, side]) => (
                    <button
                      key={label}
                      type="button"
                      aria-label={label}
                      className={`${controlClass} absolute top-1/2 -translate-y-1/2 pb-1 text-3xl! max-sm:pointer-coarse:hidden ${side}`}
                      onClick={() => step(by)}
                    >
                      {arrow}
                    </button>
                  ))}
              </div>
              {commenting && photo.commentsFor && (
                <CommentPanel
                  key={photo.commentsFor}
                  photographer={photographer}
                  imageId={photo.commentsFor}
                  name={photo.name}
                  thumbSrc={photo.thumbSrc}
                  initialDraft={drafts.get(photo.commentsFor) ?? ""}
                  onDraftChange={(text) => drafts.set(photo.commentsFor!, text)}
                />
              )}
            </div>

            {photos.length > 1 && (
              // Hidden on short screens, such as a phone held sideways.
              <ul className="relative flex gap-2 overflow-x-auto p-3 [@media(max-height:32rem)]:hidden">
                {photos.map((p, i) => (
                  // The auto margins center a short strip, and still let a
                  // long one scroll to both ends.
                  <li
                    key={p.thumbSrc}
                    className="shrink-0 first:ml-auto last:mr-auto"
                  >
                    <button
                      ref={i === index ? current : null}
                      type="button"
                      aria-label={t.show(p.name)}
                      aria-current={i === index}
                      onClick={() => setIndex(i)}
                      className={`block size-14 cursor-pointer overflow-hidden rounded-lg transition sm:size-16 ${
                        i === index
                          ? "ring-2 ring-white"
                          : "opacity-50 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.thumbSrc}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </dialog>
    </OpenPhoto>
  );
}

/**
 * A grid tile's click target. On hover or keyboard focus, the photo moves in
 * and a camera's autofocus frame snaps onto it.
 *
 * The frame stays in the middle so the corners are free for per-photo actions
 * (favorite, comments). Those must sit beside this button, not inside it: a
 * button can't contain another.
 */
export function PhotoButton({
  index,
  label,
  children,
}: {
  index: number;
  label: string;
  children: React.ReactNode;
}) {
  const open = useContext(OpenPhoto);
  const { viewer: t } = useT();
  return (
    <button
      type="button"
      aria-label={t.open(label)}
      data-photo={index}
      onClick={() => open(index)}
      className="group relative block h-full w-full cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 [&>img]:transition [&>img]:duration-700 [&>img]:ease-out motion-safe:hover:[&>img]:scale-110 motion-safe:focus-visible:[&>img]:scale-110"
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-radial from-slate-950/10 to-slate-950/50 opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <span className="relative flex size-20 items-center justify-center transition duration-500 ease-out motion-safe:scale-150 motion-safe:group-hover:scale-100 motion-safe:group-focus-visible:scale-100">
          {[
            "left-0 top-0 rounded-tl-lg border-l-2 border-t-2",
            "right-0 top-0 rounded-tr-lg border-r-2 border-t-2",
            "bottom-0 left-0 rounded-bl-lg border-b-2 border-l-2",
            "bottom-0 right-0 rounded-br-lg border-b-2 border-r-2",
          ].map((corner) => (
            <span
              key={corner}
              className={`absolute size-5 border-white drop-shadow ${corner}`}
            />
          ))}
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white drop-shadow">
            {t.view}
          </span>
        </span>
      </span>
    </button>
  );
}
