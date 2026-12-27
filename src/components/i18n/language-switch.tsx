"use client";

import { useTransition } from "react";

import { LOCALES } from "@/lib/i18n";

import { setLocale } from "./actions";
import { useLocale, useT } from "./provider";

/** VI / EN. */
export function LanguageSwitch() {
  const current = useLocale();
  const t = useT();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label={t.language}
      className="inline-flex h-10 rounded-full bg-white shadow-[0_0_0_1px] shadow-slate-300 dark:bg-slate-900 dark:shadow-slate-700"
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          aria-pressed={locale === current}
          disabled={pending}
          onClick={() => {
            if (locale !== current) startTransition(() => setLocale(locale));
          }}
          className="h-10 min-w-10 cursor-pointer rounded-full px-3 text-xs font-semibold text-slate-600 uppercase focus-visible:outline-2 focus-visible:outline-indigo-600 aria-pressed:bg-indigo-950 aria-pressed:text-white dark:text-slate-300 dark:aria-pressed:bg-indigo-700"
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
