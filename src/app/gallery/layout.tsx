import Link from "next/link";
import { Suspense } from "react";

import { ApertureIcon } from "@/components/auth/ui";
import { BrandName } from "@/components/i18n/brand-name";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { getCurrentUser } from "@/lib/auth/dal";

import { AccountMenu } from "./account-menu";

async function Account() {
  const user = await getCurrentUser();
  return user && <AccountMenu email={user.email} />;
}

// Shared chrome only. It does not check the session: every page under it does.
export default function GalleryLayout({ children }: LayoutProps<"/gallery">) {
  return (
    <div className="flex flex-1 flex-col bg-slate-50 dark:bg-slate-950">
      <header
        style={{ viewTransitionName: "site-header" }}
        className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 sm:py-6"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30">
            <ApertureIcon className="size-5" />
          </span>
          <BrandName />
        </Link>
        {/* The session is request-time work, so the shell doesn't wait. */}
        <div className="flex items-center gap-3">
          <Suspense fallback={<div className="size-10" />}>
            <Account />
          </Suspense>
          <LanguageSwitch />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 sm:px-6">
        {children}
      </main>
    </div>
  );
}
