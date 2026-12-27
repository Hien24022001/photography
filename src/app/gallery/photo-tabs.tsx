"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import type { Orientation } from "@/lib/drive/orientation";
import { createFavoriteToggle } from "@/lib/favorites/toggle";

import { DownloadLink } from "./download-link";
import { FavoriteButton } from "./favorite-button";
import { GalleryHeader } from "./gallery-header";
import { Masonry } from "./masonry";
import { PhotoButton, PhotoViewer } from "./photo-viewer";

// The first rows are on screen right away, so they load at once. The rest wait
// until the visitor scrolls near them.
const EAGER_PHOTOS = 8;

type Photo = {
  id: string;
  name: string;
  orientation: Orientation;
  thumbSrc: string;
  previewSrc: string;
  fullSrc: string;
  /** The original of an edited photo, for the before/after view. */
  beforeSrc?: string;
  /** Drive file id, set when the visitor can comment on this photo. */
  commentsFor?: string;
  /** Notes in this photo's thread, as far as the visitor may see. */
  commentCount?: number;
  /** Shown on the tile: something about this file needs fixing in Drive. */
  warning?: string;
};

async function save(id: string, on: boolean) {
  const res = await fetch(`/api/favorites/${id}`, {
    method: on ? "POST" : "DELETE",
  });
  if (!res.ok) throw new Error(String(res.status));
}

/**
 * A folder's header and its All, Workbook and Edited tabs. All and Workbook show the same
 * photos and share one set of hearts, so a change in one is there at once in
 * the other. Edited shows the finished edits, which have no hearts. The tab is
 * kept in the URL (?tab=workbook, ?tab=edited) without asking the server again.
 */
export function PhotoTabs({
  folderId,
  name,
  photos,
  editedPhotos,
  favoriteIds,
}: {
  folderId: string;
  name: string;
  photos: Photo[];
  editedPhotos: Photo[];
  /** Null for the photographer, who has no hearts and no Workbook. */
  favoriteIds: string[] | null;
}) {
  const [hearted, setHearted] = useState(() => new Set(favoriteIds));
  const [failed, setFailed] = useState(() => new Set<string>());
  const [toggle] = useState(() => {
    const withId = (ids: Set<string>, id: string, on: boolean) => {
      const next = new Set(ids);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    };
    return createFavoriteToggle({
      saved: favoriteIds ?? [],
      save,
      show: (id, on, didFail) => {
        setHearted((ids) => withId(ids, id, on));
        setFailed((ids) => withId(ids, id, didFail));
      },
    });
  });

  const tab = useSearchParams().get("tab");
  // Anything unknown, and the Workbook for someone without one, means All.
  const current =
    tab === "edited" || (tab === "workbook" && favoriteIds !== null)
      ? tab
      : "all";
  const picks = photos.filter((photo) => hearted.has(photo.id));
  const shown = { all: photos, workbook: picks, edited: editedPhotos }[current];
  const empty = {
    all: "There are no photos here yet.",
    workbook:
      "No favorites yet. Tap the heart on a photo in All to add it here.",
    edited: "No edited photos yet. Finished edits will show up here.",
  }[current];
  const hearts = favoriteIds !== null && current !== "edited";
  const flagged = shown.filter((photo) => photo.warning).length;

  const tabs = [
    { id: "all", label: "All", query: "" },
    ...(favoriteIds
      ? [
          {
            id: "workbook",
            label: `Workbook (${picks.length})`,
            query: "?tab=workbook",
          },
        ]
      : []),
    {
      id: "edited",
      label: `Edited (${editedPhotos.length})`,
      query: "?tab=edited",
    },
  ];

  // Switches tab without asking the server again.
  const open = (query: string) => {
    if (query === window.location.search) return;
    window.history.pushState(null, "", query || window.location.pathname);
  };

  const notes = editedPhotos.reduce(
    (sum, photo) => sum + (photo.commentCount ?? 0),
    0,
  );
  const stats = [
    { query: "", count: photos.length, one: "photo", many: "photos" },
    ...(favoriteIds
      ? [
          {
            query: "?tab=workbook",
            count: picks.length,
            one: "pick",
            many: "picks",
          },
        ]
      : []),
    {
      query: "?tab=edited",
      count: editedPhotos.length,
      one: "edited",
      many: "edited",
    },
    // The notes are on the edited photos.
    ...(notes
      ? [{ query: "?tab=edited", count: notes, one: "note", many: "notes" }]
      : []),
  ];

  return (
    <>
      <GalleryHeader
        name={name}
        thumbs={photos.slice(0, 3).map((photo) => photo.thumbSrc)}
        stats={stats}
        onOpen={open}
      />
      <nav aria-label="Gallery tabs" className="mt-6 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={tab.id === current ? "page" : undefined}
            onClick={() => {
              if (tab.id !== current) open(tab.query);
            }}
            className="cursor-pointer rounded-full px-5 py-2 text-sm font-semibold tabular-nums text-slate-600 transition hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 aria-[current=page]:cursor-default aria-[current=page]:bg-slate-900 aria-[current=page]:text-white dark:text-slate-300 dark:hover:bg-white/10 dark:aria-[current=page]:bg-white dark:aria-[current=page]:text-slate-900"
          >
            {tab.label}
          </button>
        ))}
      </nav>
      {flagged > 0 && (
        <p className="mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">
          {flagged === 1
            ? "1 edited photo isn't matched to an original."
            : `${flagged} edited photos aren't matched to an original.`}{" "}
          Clients can&apos;t see unmatched edits. An edit needs the same
          filename as exactly one original (the extension doesn&apos;t matter).
        </p>
      )}
      {/* For clients: the Workbook and Edited tabs, when not empty. */}
      {favoriteIds !== null && current !== "all" && shown.length > 0 && (
        // Saved as a file by the server's headers. `download` keeps the page in
        // place if the server answers with an error instead.
        <a
          href={`/api/folders/${folderId}/zip?set=${current}`}
          download
          className="mt-4 inline-block rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/10"
        >
          Download all as zip
        </a>
      )}
      {shown.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {empty}
        </p>
      ) : (
        <div className="mt-6">
          {/* Keyed, so each tab gets a viewer of its own photos. */}
          <PhotoViewer
            key={current}
            photos={shown}
            // Only the photographer has no favorites.
            photographer={favoriteIds === null}
          >
            <Masonry
              tiles={shown.map((photo, i) => ({
                key: photo.id,
                orientation: photo.orientation,
                content: (
                  <div className="relative h-full w-full bg-white p-1 shadow-md shadow-slate-900/10 transition duration-300 hover:shadow-xl motion-safe:hover:-translate-y-1 sm:p-3 dark:bg-slate-800">
                    <PhotoButton index={i} label={photo.name}>
                      {/* A plain img: the signed URL needs this browser's
                          session cookie, which the next/image optimizer would
                          not send. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.thumbSrc}
                        alt={photo.name}
                        loading={i < EAGER_PHOTOS ? "eager" : "lazy"}
                        decoding="async"
                        className="h-full w-full bg-slate-100 object-cover dark:bg-slate-900"
                      />
                    </PhotoButton>
                    {!!photo.commentCount && (
                      <p className="pointer-events-none absolute left-2 top-2 flex items-center gap-1 rounded-full bg-linear-to-br from-indigo-600 to-fuchsia-600 p-2 text-xs font-semibold leading-none tabular-nums text-white shadow-md sm:left-4 sm:top-4">
                        <svg
                          aria-hidden
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="size-3"
                        >
                          <path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                        </svg>
                        <span aria-hidden>{photo.commentCount}</span>
                        <span className="sr-only">
                          {photo.commentCount}{" "}
                          {photo.commentCount === 1 ? "note" : "notes"}
                        </span>
                      </p>
                    )}
                    {photo.warning && (
                      // Lets taps through to the photo underneath.
                      <p className="pointer-events-none absolute inset-x-1 bottom-1 bg-amber-300/95 px-2 py-1 text-xs font-semibold text-amber-950 sm:inset-x-3 sm:bottom-3">
                        {photo.warning}
                        <span className="block truncate font-normal">
                          {photo.name}
                        </span>
                      </p>
                    )}
                    {/* Beside the photo's button, not inside it. */}
                    <div className="absolute right-2 top-2 flex items-center gap-1 sm:right-4 sm:top-4">
                      <DownloadLink
                        name={photo.name}
                        fullSrc={photo.fullSrc}
                        className="flex size-10 items-center justify-center rounded-full bg-slate-950/45 text-white shadow-md shadow-slate-950/40 transition hover:bg-slate-950/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                      />
                      {hearts && (
                        <FavoriteButton
                          name={photo.name}
                          on={hearted.has(photo.id)}
                          failed={failed.has(photo.id)}
                          onToggle={() => void toggle(photo.id)}
                        />
                      )}
                    </div>
                  </div>
                ),
              }))}
            />
          </PhotoViewer>
        </div>
      )}
    </>
  );
}
