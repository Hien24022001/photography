"use client";

import { submitClass } from "@/components/auth/ui";
import { useT } from "@/components/i18n/provider";

// Shown when the folder can't be listed (Drive down with nothing cached, or the
// folder is gone). No error details: they stay in the server logs.
export default function FolderError({ retry }: { retry: () => void }) {
  const t = useT();
  return (
    <div className="mx-auto mt-10 max-w-sm text-center">
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        {t.folder.loadFailed}
      </p>
      <button type="button" onClick={() => retry()} className={submitClass}>
        {t.tryAgain}
      </button>
    </div>
  );
}
