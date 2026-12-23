import Link from "next/link";
import { Suspense } from "react";

import { ApertureIcon } from "@/components/auth/ui";
import {
  CityNight,
  MountainSunset,
  OceanDusk,
  PineForest,
} from "@/components/home/scenes";
import { getCurrentUser } from "@/lib/auth/dal";

import { logout } from "./login/actions";

const primaryBtn =
  "inline-flex h-12 cursor-pointer items-center justify-center rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-600/40";
const ghostBtn =
  "inline-flex h-12 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white/70 px-6 text-sm font-semibold text-slate-800 backdrop-blur transition hover:-translate-y-0.5 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:hover:border-slate-500";

const features = [
  {
    title: "Private by design",
    text: "Only you can open your gallery. No public links, no guessing.",
    icon: "M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3Z",
  },
  {
    title: "Pick your favourites",
    text: "Heart the shots you love and build your workbook in a tap.",
    icon: "M12 21s-7-4.6-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.4-9.5 9-9.5 9Z",
  },
  {
    title: "Download your edits",
    text: "See before and after, then take the finished photos home.",
    icon: "M12 3v12m0 0 4-4m-4 4-4-4M4 20h16",
  },
];

function Tile({
  children,
  className = "",
  delay = "0s",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: string;
}) {
  return (
    <div
      style={{ animationDelay: delay }}
      className={`motion-safe:animate-float rounded-2xl bg-white p-1.5 shadow-xl shadow-slate-900/15 ring-1 ring-slate-900/5 dark:bg-slate-800 dark:shadow-black/40 ${className}`}
    >
      <div className="h-full w-full overflow-hidden rounded-xl">{children}</div>
    </div>
  );
}

// Auth-dependent parts are async and wrapped in <Suspense> by the page, so the
// rest of the page prerenders as a static shell (Cache Components requirement).
async function NavActions() {
  const user = await getCurrentUser();
  return (
    <nav className="flex items-center gap-2 text-sm font-medium">
      {user ? (
        <form action={logout}>
          <button
            type="submit"
            className="cursor-pointer rounded-lg px-4 py-2 text-slate-700 transition hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            Sign out
          </button>
        </form>
      ) : (
        <>
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-slate-700 transition hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            Get started
          </Link>
        </>
      )}
    </nav>
  );
}

async function HeroCopy() {
  const user = await getCurrentUser();
  return (
    <div>
      <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
        <span className="size-1.5 rounded-full bg-indigo-500" />
        {user ? "You're signed in" : "Your private photo gallery"}
      </span>

      {user ? (
        <>
          <h1 className="mt-5 text-5xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl dark:text-white">
            Welcome back,{" "}
            <span className="bg-linear-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-transparent">
              {user.username}
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-slate-600 dark:text-slate-400">
            Your gallery is on its way. Soon you&apos;ll browse, favourite and
            download your photos right here.
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-5 text-5xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl dark:text-white">
            Every frame,{" "}
            <span className="bg-linear-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-transparent">
              ready to choose.
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-slate-600 dark:text-slate-400">
            View your shoot in full quality, pick your favourites and download
            the finished edits — all in one private place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className={primaryBtn}>
              Create your account
            </Link>
            <Link href="/login" className={ghostBtn}>
              Sign in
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
          Photo Gallery
        </Link>
        <Suspense
          fallback={
            <div className="h-9 w-44 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800" />
          }
        >
          <NavActions />
        </Suspense>
      </header>

      {/* Hero */}
      <main className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-8 lg:grid-cols-2 lg:py-12">
        <Suspense fallback={<HeroSkeleton />}>
          <HeroCopy />
        </Suspense>

        {/* Collage */}
        <div
          aria-label="Sample photos"
          className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4 sm:gap-5"
        >
          <div className="space-y-4 sm:space-y-5">
            <Tile className="aspect-[3/4]" delay="0s">
              <MountainSunset className="h-full w-full" />
            </Tile>
            <Tile className="aspect-[4/3]" delay="1.2s">
              <OceanDusk className="h-full w-full" />
            </Tile>
          </div>
          <div className="mt-10 space-y-4 sm:mt-14 sm:space-y-5">
            <Tile className="aspect-[4/3]" delay="0.6s">
              <CityNight className="h-full w-full" />
            </Tile>
            <Tile className="aspect-[3/4]" delay="1.8s">
              <PineForest className="h-full w-full" />
            </Tile>
          </div>

          {/* Floating badges */}
          <div className="absolute -left-4 top-[46%] hidden rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-lg ring-1 ring-slate-900/5 sm:flex sm:items-center sm:gap-2 dark:bg-slate-800 dark:text-slate-100">
            <span className="text-rose-500">♥</span> 24 favourites
          </div>
          <div className="absolute -right-3 bottom-6 hidden rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-lg ring-1 ring-slate-900/5 sm:flex sm:items-center sm:gap-2 dark:bg-slate-800 dark:text-slate-100">
            <span className="text-emerald-500">✓</span> Edits ready
          </div>
        </div>
      </main>

      {/* Features */}
      <section className="relative mx-auto grid w-full max-w-6xl gap-4 px-6 pb-8 pt-6 sm:grid-cols-3">
        {features.map((f) => (
          <div
            key={f.title}
            className="rounded-2xl border border-slate-200/80 bg-white/70 p-5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/50"
          >
            <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d={f.icon} />
              </svg>
            </span>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {f.title}
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {f.text}
            </p>
          </div>
        ))}
      </section>

      <footer className="relative py-6 text-center text-xs text-slate-400 dark:text-slate-500">
        Photos shown are illustrations.
      </footer>
    </div>
  );
}
