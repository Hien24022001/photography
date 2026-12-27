"use client";

import Link from "next/link";

import { useT } from "@/components/i18n/provider";

export function BackLink() {
  const t = useT();
  return (
    <Link
      href="/gallery"
      transitionTypes={["nav-back"]}
      className="group mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-950 py-2.5 pr-5 pl-4 text-sm font-semibold text-white shadow-md shadow-indigo-950/25 transition hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:ring-1 dark:ring-indigo-700"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 motion-safe:transition-transform motion-safe:group-hover:-translate-x-0.5"
      >
        <path d="M19 12H5m0 0 6-6m-6 6 6 6" />
      </svg>
      {t.folder.back}
    </Link>
  );
}
