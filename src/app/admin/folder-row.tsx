"use client";

import { unmapFolder } from "./actions";

export function FolderRow({
  mappingId,
  name,
  clientEmail,
}: {
  mappingId: string;
  name: string;
  clientEmail: string;
}) {
  return (
    <li className="flex items-center justify-between gap-2">
      <span className="min-w-0 break-words">📁 {name}</span>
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
