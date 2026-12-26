import Link from "next/link";

import { ApertureIcon } from "@/components/auth/ui";

import { logout } from "../login/actions";

// Shared chrome only. It does not check the session: every page under it does.
export default function GalleryLayout({ children }: LayoutProps<"/gallery">) {
  return (
    <div className="flex flex-1 flex-col bg-slate-50 dark:bg-slate-950">
      <header
        style={{ viewTransitionName: "site-header" }}
        className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 sm:py-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30">
            <ApertureIcon className="size-5" />
          </span>
          Photo Gallery
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            Sign out
          </button>
        </form>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 sm:px-6">
        {children}
      </main>
    </div>
  );
}
