import Link from "next/link";
import { Suspense } from "react";

import { ApertureIcon } from "@/components/auth/ui";
import { Collage, Features } from "@/components/home/sections";
import { BrandName } from "@/components/i18n/brand-name";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { getCurrentUser } from "@/lib/auth/dal";
import { getT } from "@/lib/i18n/server";

import { logout } from "./login/actions";

const primaryBtn =
  "inline-flex h-12 cursor-pointer items-center justify-center rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-600/40";

// Auth-dependent parts are async and wrapped in <Suspense> by the page, so the
// rest of the page prerenders as a static shell (Cache Components requirement).
async function NavActions() {
  const user = await getCurrentUser();
  const t = await getT();
  return (
    <nav className="flex items-center gap-2 text-sm font-medium">
      {user ? (
        <form action={logout}>
          <button
            type="submit"
            className="cursor-pointer rounded-lg px-4 py-2 text-slate-700 transition hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            {t.signOut}
          </button>
        </form>
      ) : (
        <>
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-slate-700 transition hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            {t.signIn}
          </Link>
        </>
      )}
    </nav>
  );
}

async function HeroCopy() {
  const user = await getCurrentUser();
  const t = await getT();
  return (
    <div>
      <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
        <span className="size-1.5 rounded-full bg-indigo-500" />
        {user ? t.home.signedInBadge : t.home.badge}
      </span>

      {user ? (
        <>
          <h1 className="mt-5 text-5xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl dark:text-white">
            {t.home.welcome}{" "}
            <span className="bg-linear-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-transparent">
              {user.email}
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-slate-600 dark:text-slate-400">
            {t.home.welcomeText}
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-5 text-5xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl dark:text-white">
            {t.home.heroStart}{" "}
            <span className="bg-linear-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-transparent">
              {t.home.heroEnd}
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-slate-600 dark:text-slate-400">
            {t.home.heroText}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className={primaryBtn}>
              {t.signIn}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function HeroSkeleton() {
  return (
    <div aria-hidden className="space-y-5">
      <div className="h-6 w-44 animate-pulse rounded-full bg-slate-200/70 dark:bg-slate-800" />
      <div className="h-32 w-full max-w-lg animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
      <div className="h-16 w-full max-w-md animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
    </div>
  );
}

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      <div className="pointer-events-none absolute -left-40 -top-40 size-[34rem] rounded-full bg-indigo-400/25 blur-3xl dark:bg-indigo-600/20" />
      <div className="pointer-events-none absolute -bottom-48 -right-32 size-[34rem] rounded-full bg-fuchsia-400/20 blur-3xl dark:bg-fuchsia-600/15" />

      {/* Nav */}
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30">
            <ApertureIcon className="size-5" />
          </span>
          <BrandName />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <Suspense
            fallback={
              <div className="h-9 w-44 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800" />
            }
          >
            <NavActions />
          </Suspense>
        </div>
      </header>

      {/* Hero */}
      <main className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-8 lg:grid-cols-2 lg:py-12">
        <Suspense fallback={<HeroSkeleton />}>
          <HeroCopy />
        </Suspense>

        <Collage />
      </main>

      <Features />
    </div>
  );
}
