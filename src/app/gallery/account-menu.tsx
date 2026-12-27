"use client";

import { useEffect, useRef, useState } from "react";

import { useT } from "@/components/i18n/provider";

import { logout } from "../login/actions";

/** Who is signed in, and the profile icon that holds the way out. */
export function AccountMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const t = useT();

  // A press anywhere else, or Escape, closes it.
  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative flex items-center gap-3">
      {/* Beside the icon where there is room; on a phone, in the menu. */}
      <p className="hidden text-sm text-slate-500 sm:block dark:text-slate-400">
        {t.signedInAs}{" "}
        <span className="font-semibold text-slate-900 dark:text-white">
          {email}
        </span>
      </p>
      <button
        type="button"
        aria-label={t.account}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-indigo-950 text-white shadow-md shadow-indigo-950/25 transition hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-700"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="size-5"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-12 right-0 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/15 dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-3 sm:hidden">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.signedInAs}
            </p>
            <p className="text-sm font-semibold break-all text-slate-900 dark:text-white">
              {email}
            </p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="w-full cursor-pointer rounded-full border border-slate-300 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/10"
            >
              {t.logOut}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
