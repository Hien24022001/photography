"use client";

import { useRef, useState, useTransition } from "react";

import { completePicks } from "./actions";

const boxClass =
  "mt-4 flex flex-col items-start gap-3 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between";

/**
 * In the Workbook: lets the client say their picks are final, after asking
 * once more. Afterwards it says that they are.
 */
export function CompletePicks({
  folderId,
  count,
  completed,
}: {
  folderId: string;
  count: number;
  completed: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (completed) {
    return (
      <p
        className={`${boxClass} border-emerald-300 bg-emerald-50 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100`}
      >
        ✓ Your picks are complete and hearts are locked. To change them, ask
        your photographer to reopen them.
      </p>
    );
  }

  const photos = `${count} ${count === 1 ? "photo" : "photos"}`;

  return (
    <div
      className={`${boxClass} border-indigo-300 bg-white dark:border-indigo-700 dark:bg-slate-900`}
    >
      <p className="text-sm text-slate-700 dark:text-slate-200">
        Happy with your {photos}? Mark your picks as complete.
      </p>
      <button
        type="button"
        onClick={() => {
          setError(undefined);
          dialog.current?.showModal();
        }}
        className="shrink-0 cursor-pointer rounded-full bg-indigo-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-700 dark:hover:bg-indigo-600"
      >
        Complete my picks
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="complete-title"
        className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:bg-slate-900 dark:text-white"
      >
        <div className="p-6 sm:p-8">
          <h2
            id="complete-title"
            className="text-xl font-semibold tracking-tight"
          >
            Complete your picks?
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            You picked {photos}. After you confirm, you can&apos;t add or remove
            hearts in this gallery.
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-rose-600">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              // Where the focus starts: the choice that changes nothing.
              autoFocus
              onClick={() => dialog.current?.close()}
              className="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10"
            >
              Keep picking
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await completePicks(folderId);
                  if (result.error) setError(result.error);
                  else dialog.current?.close();
                })
              }
              className="cursor-pointer rounded-full bg-indigo-950 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60 dark:bg-indigo-700 dark:hover:bg-indigo-600"
            >
              {pending ? "Saving…" : "Yes, complete"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
