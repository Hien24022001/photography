"use client";

import { useRef, useState } from "react";

/**
 * The heart on a photo. Changes at once and saves in the background; if saving
 * fails, it goes back to what was last saved and says so.
 */
export function FavoriteButton({
  fileId,
  name,
  saved,
}: {
  fileId: string;
  name: string;
  saved: boolean;
}) {
  const [on, setOn] = useState(saved);
  const [failed, setFailed] = useState(false);
  // What the server has, what was tapped last, and whether a save is running.
  const confirmed = useRef(saved);
  const wanted = useRef(saved);
  const saving = useRef(false);

  // One request at a time, so quick taps can't reach the server out of order.
  async function toggle() {
    wanted.current = !wanted.current;
    setOn(wanted.current);
    setFailed(false);
    if (saving.current) return;

    saving.current = true;
    while (wanted.current !== confirmed.current) {
      const next = wanted.current;
      try {
        const res = await fetch(`/api/favorites/${fileId}`, {
          method: next ? "POST" : "DELETE",
        });
        if (!res.ok) throw new Error(String(res.status));
        confirmed.current = next;
      } catch {
        wanted.current = confirmed.current;
        setOn(confirmed.current);
        setFailed(true);
      }
    }
    saving.current = false;
  }

  return (
    <div className="absolute right-2 top-2 flex items-center gap-1 sm:right-4 sm:top-4">
      <p
        role="status"
        className="rounded-full bg-slate-950/70 text-xs font-semibold text-white not-empty:px-2 not-empty:py-1"
      >
        {failed && "Not saved"}
      </p>
      <button
        type="button"
        aria-label={`Favorite ${name}`}
        aria-pressed={on}
        onClick={toggle}
        className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-slate-950/45 text-white shadow-md shadow-slate-950/40 transition hover:bg-slate-950/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 aria-pressed:text-rose-500 aria-pressed:bg-white/90 aria-pressed:hover:bg-white"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill={on ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.2-8.5 11.2-8.5 11.2Z" />
        </svg>
      </button>
    </div>
  );
}
