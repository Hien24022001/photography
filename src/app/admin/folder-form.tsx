"use client";

import { useActionState } from "react";

import { useT } from "@/components/i18n/provider";

import { mapFolder, type MapFolderState } from "./actions";

export function FolderForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState<MapFolderState, FormData>(
    mapFolder,
    undefined,
  );
  const { admin: t } = useT();
  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex gap-2">
        <input
          name="folder"
          required
          aria-label={t.folderLabel}
          placeholder={t.folderPlaceholder}
          className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-4 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-10 shrink-0 cursor-pointer rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
        >
          {pending ? t.checking : t.addFolder}
        </button>
      </div>
      {state?.error && (
        <p
          role="alert"
          className="text-sm font-medium text-rose-600 dark:text-rose-400"
        >
          {state.error}
        </p>
      )}
      {state?.mapped && (
        <p
          role="status"
          className="text-sm font-medium text-emerald-700 dark:text-emerald-400"
        >
          {t.mapped(state.mapped)}
        </p>
      )}
    </form>
  );
}
