import Link from "next/link";
import { Suspense } from "react";

import { ApertureIcon } from "@/components/auth/ui";
import { requireUser } from "@/lib/auth/guards";
import { getMappedFolders } from "@/lib/drive/access";

import { logout } from "../login/actions";

export const metadata = { title: "Your gallery" };

// Reading the session is request-time work, so it sits behind Suspense and the
// shell around it can still be prerendered (Cache Components).
async function FolderList() {
  const user = await requireUser();
  // Only this user's mappings, so no other client's folder can appear here.
  const folders = await getMappedFolders(user.id);

  return (
    <>
      <p className="mt-2 break-all text-sm text-slate-500 dark:text-slate-400">
        Signed in as {user.email}
      </p>
      {folders.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          There are no galleries for you yet. Your photographer will add your
          shoot here.
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {folders.map((f) => (
            <li
              key={f.id}
              className="break-words rounded-2xl border border-slate-200 bg-white p-6 text-lg font-semibold text-slate-900 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 dark:text-white"
            >
              {f.name}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function GalleryPage() {
  return (
    <div className="flex flex-1 flex-col bg-slate-50 dark:bg-slate-950">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-12">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Your gallery
        </h1>
        <Suspense fallback={null}>
          <FolderList />
        </Suspense>
      </main>
    </div>
  );
}
