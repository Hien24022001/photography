"use client";

import { useT } from "@/components/i18n/provider";

// What a client can do here, beside the title.
const actions = [
  {
    id: "pick",
    icon: "M12 20s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 6.5a4.6 4.6 0 0 1 8 3.1C20 15.4 12 20 12 20Z",
  },
  {
    id: "change",
    icon: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4",
  },
  { id: "download", icon: "M12 4v11m0 0-5-5m5 5 5-5M5 20h14" },
] as const;

export function GalleryIntro() {
  const { galleries: t } = useT();
  return (
    <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
          {t.eyebrow}
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          {t.titleStart}{" "}
          <span className="bg-linear-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-transparent">
            {t.titleEnd}
          </span>
        </h1>
        <p className="mt-4 text-base text-slate-600 dark:text-slate-300">
          {t.subtitle}
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3 lg:max-w-2xl lg:flex-1">
        {actions.map((action) => (
          <li
            key={action.id}
            className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-col dark:border-slate-800 dark:bg-slate-900"
          >
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-950 dark:bg-indigo-950 dark:text-indigo-100"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d={action.icon} />
              </svg>
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.actions[action.id].title}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t.actions[action.id].text}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
