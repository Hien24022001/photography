"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

type Photo = {
  name: string;
  thumbSrc: string;
  /** Screen-sized copy: a fraction of the original's download. */
  previewSrc: string;
  /** The original file, fetched only to zoom in. */
  fullSrc: string;
};

const OpenPhoto = createContext<(index: number) => void>(() => {});

const controlClass =
  "flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white";

/**
 * Full-screen view of one photo at a time. Wraps the grid, whose
 * <PhotoButton>s open it. A native modal dialog, so focus stays inside, Esc
 * closes it and focus returns to the photo that opened it.
 */
export function PhotoViewer({
  photos,
  children,
}: {
  photos: Photo[];
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const photo = index === null ? undefined : photos[index];

  function open(i: number) {
    setIndex(i);
    dialog.current?.showModal();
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
      {children}
      <dialog
        ref={dialog}
        aria-label={photo?.name ?? "Photo"}
        onClose={() => setIndex(null)}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          // The photo (which may have focus) is about to be replaced; keep
          // focus in the dialog so the next key press still arrives.
          dialog.current?.focus();
          step(e.key === "ArrowLeft" ? -1 : 1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-slate-950/95 p-0 text-white outline-none backdrop:bg-slate-950"
      >
        {photo && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 p-3">
              <p className="min-w-0 truncate text-sm text-white/80">
                {photo.name}
                <span className="ml-3 text-white/50">
                  {index! + 1} / {photos.length}
                </span>
              </p>
              <button
                type="button"
                aria-label="Close"
                className={`${controlClass} shrink-0`}
                onClick={() => dialog.current?.close()}
              >
                ✕
              </button>
            </div>
            {/* Keyed, so loading and zoom start over for each photo. */}
            <FullPhoto key={photo.fullSrc} photo={photo} />
            {photos.length > 1 && (
              <div className="flex justify-center gap-6 p-3">
                <button
                  type="button"
                  aria-label="Previous photo"
                  className={controlClass}
                  onClick={() => step(-1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  className={controlClass}
                  onClick={() => step(1)}
                >
                  →
                </button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </OpenPhoto>
  );
}

/**
 * Shows the preview, fitted to the screen. Clicking it downloads the original
 * and shows that at 100%; clicking again fits it back.
 */
function FullPhoto({ photo }: { photo: Photo }) {
  const [previewReady, setPreviewReady] = useState(false);
  const [zoomWanted, setZoomWanted] = useState(false);
  const [originalWanted, setOriginalWanted] = useState(false);
  const [originalReady, setOriginalReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const zoomed = zoomWanted && originalReady;
  const loading = !previewReady
    ? "Loading photo…"
    : zoomWanted && !originalReady
      ? "Loading full resolution…"
      : null;

  if (failed) {
    // Most likely the signed link expired while the page was left open.
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center text-sm text-white/80">
        <p>We couldn&apos;t load this photo. Reload the page and try again.</p>
        <button
          type="button"
          className="cursor-pointer rounded-full bg-white px-5 py-2 font-semibold text-slate-900"
          onClick={() => window.location.reload()}
        >
          Reload
        </button>
      </div>
    );
  }

  const fitClass = "h-full w-full object-contain";

  return (
    <div className="relative min-h-0 flex-1">
      {!previewReady && (
        // The thumbnail, already loaded by the grid, stands in.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo.thumbSrc}
          alt=""
          className="absolute inset-0 h-full w-full object-contain blur-sm"
        />
      )}
      <div className="absolute inset-0 flex overflow-auto overscroll-contain">
        <button
          type="button"
          aria-label={zoomed ? "Fit to screen" : "Zoom to full size"}
          onClick={() => {
            setZoomWanted((z) => !z);
            setOriginalWanted(true);
          }}
          // m-auto centers, and still lets every edge be scrolled to.
          className={`m-auto ${
            zoomed ? "shrink-0 cursor-zoom-out" : "h-full w-full cursor-zoom-in"
          }`}
        >
          {/* Plain imgs, for the same reason as in the grid. */}
          {!originalReady && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo.previewSrc}
              alt={photo.name}
              onLoad={() => setPreviewReady(true)}
              onError={() => setFailed(true)}
              className={`${fitClass} ${previewReady ? "" : "opacity-0"}`}
            />
          )}
          {originalWanted && (
            // Hidden until it has fully arrived, then replaces the preview.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo.fullSrc}
              alt={photo.name}
              onLoad={() => setOriginalReady(true)}
              onError={() => setFailed(true)}
              className={
                originalReady ? (zoomed ? "max-w-none" : fitClass) : "hidden"
              }
            />
          )}
        </button>
      </div>
      {loading && (
        <p
          role="status"
          className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-slate-950/70 px-4 py-1.5 text-xs"
        >
          {loading}
        </p>
      )}
    </div>
  );
}

/** A grid tile's click target. */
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
  return (
    <button
      type="button"
      aria-label={`Open ${label}`}
      onClick={() => open(index)}
      className="block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
    >
      {children}
    </button>
  );
}
