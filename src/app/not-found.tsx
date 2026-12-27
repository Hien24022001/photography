"use client";

import Link from "next/link";

import { footerLinkClass } from "@/components/auth/ui";
import { useT } from "@/components/i18n/provider";

export default function NotFound() {
  const { notFound: t } = useT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">{t.text}</p>
      <Link href="/" className={footerLinkClass}>
        {t.home}
      </Link>
    </main>
  );
}
