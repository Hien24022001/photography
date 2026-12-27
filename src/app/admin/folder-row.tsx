"use client";

import Link from "next/link";

import { reopenPicks, unmapFolder } from "./actions";

export function FolderRow({
  mappingId,
  folderId,
  name,
  clientEmail,
  picksCompletedOn,
}: {
  mappingId: string;
  folderId: string;
  name: string;
  clientEmail: string;
  /** Set once the client has marked their picks complete. */
  picksCompletedOn?: string;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2">
      <Link
        href={`/gallery/${folderId}?tab=edited`}
        className="min-w-0 break-words underline-offset-4 hover:underline"
      >
        📁 {name}
      </Link>
      <form
        action={unmapFolder}
        onSubmit={(e) => {
          if (
            !window.confirm(
              `Remove "${name}" from ${clientEmail}? They will lose access to it.`,
            )
          ) {
            e.preventDefault();
          }
        }}
      >
        <input type="hidden" name="mappingId" value={mappingId} />
        <button
          type="submit"
          className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-slate-900/5 dark:text-rose-400 dark:hover:bg-white/10"
        >
          Remove
        </button>
      </form>
      {picksCompletedOn && (
        <div className="flex basis-full items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            ✓ Picks completed {picksCompletedOn}
          </span>
          <form
            action={reopenPicks}
            onSubmit={(e) => {
              if (
                !window.confirm(
                  `Let ${clientEmail} change their picks in "${name}" again?`,
                )
              ) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="mappingId" value={mappingId} />
            <button
              type="submit"
              className="cursor-pointer rounded-lg px-2 py-1 font-semibold text-indigo-600 transition hover:bg-slate-900/5 dark:text-indigo-400 dark:hover:bg-white/10"
            >
              Reopen picks
            </button>
          </form>
        </div>
      )}
    </li>
  );
}
