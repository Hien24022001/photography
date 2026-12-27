"use client";

import Link from "next/link";

import { unmapFolder } from "./actions";

export function FolderRow({
  mappingId,
  folderId,
  name,
  clientEmail,
}: {
  mappingId: string;
  folderId: string;
  name: string;
  clientEmail: string;
}) {
  return (
    <li className="flex items-center justify-between gap-2">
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
    </li>
  );
}
