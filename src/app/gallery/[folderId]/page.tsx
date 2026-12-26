import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";

import { footerLinkClass } from "@/components/auth/ui";
import { requireUser } from "@/lib/auth/guards";
import { canViewFolder, getMappedFolders } from "@/lib/drive/access";
import { listFolderImagesCached } from "@/lib/drive/cache";
import { assertDriveId } from "@/lib/drive/list";
import { signedImagePath } from "@/lib/drive/signed-url";

import { PageTransition, Skeleton } from "../motion";

export const metadata = { title: "All photos" };

const gridClass = "mt-6 flex flex-wrap justify-center gap-4";

// One fixed frame per orientation. All share a height, so rows stay even, and
// the width comes from the frame, not the file: nothing moves as photos load.
const frameClass = {
  horizontal: "aspect-[3/2] h-36 sm:h-60",
  vertical: "aspect-[2/3] h-36 sm:h-60",
};

async function AllPhotos({ params }: PageProps<"/gallery/[folderId]">) {
  const user = await requireUser();
  const { folderId } = await params;

  // The id comes from the URL: reject junk, then check it against this user's
  // mappings. Someone else's folder gets the same 404 as a missing one.
  try {
    assertDriveId(folderId);
  } catch {
    notFound();
  }
  if (!(await canViewFolder(user, folderId))) notFound();

  const [folders, images] = await Promise.all([
    getMappedFolders(user.id),
    listFolderImagesCached(folderId),
  ]);
  const name = folders.find((f) => f.id === folderId)?.name ?? "Gallery";

  const cover = images[0]
    ? signedImagePath(user.id, images[0].id, "thumb")
    : null;

  return (
    <>
      <div className="relative mt-4 overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-12 text-white shadow-xl shadow-slate-900/15 sm:px-10 sm:py-16">
        {cover && (
          // Blurred, so the small thumbnail is enough for a wide banner.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
          />
        )}
        <div className="absolute inset-0 bg-slate-950/45" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
            {images.length} {images.length === 1 ? "photo" : "photos"}
          </p>
          <h1 className="mt-3 break-words text-4xl font-semibold tracking-tight sm:text-5xl">
            {name}
          </h1>
        </div>
      </div>
      <nav aria-label="Gallery tabs" className="mt-6">
        <span
          aria-current="page"
          className="inline-block rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-900"
        >
          All
        </span>
      </nav>
      {images.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          There are no photos here yet.
        </p>
      ) : (
        <ul className={gridClass}>
          {images.map((image) => (
            <li
              key={image.id}
              className={`${frameClass[image.orientation]} overflow-hidden rounded-xl bg-slate-200 shadow-sm transition duration-300 hover:shadow-xl motion-safe:hover:-translate-y-1 dark:bg-slate-800`}
            >
              {/* A plain img: the signed URL needs this browser's session
                  cookie, which the next/image optimizer would not send. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={signedImagePath(user.id, image.id, "thumb")}
                alt={image.name}
                className="h-full w-full object-cover"
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function FolderSkeleton() {
  return (
    <div role="status" aria-label="Loading photos">
      <Skeleton className="mt-4 h-44 rounded-3xl sm:h-56" />
      <Skeleton className="mt-6 h-9 w-20 rounded-full" />
      <div className={gridClass}>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton
            key={i}
            className={`${frameClass.horizontal} rounded-xl`}
          />
        ))}
      </div>
    </div>
  );
}

export default function FolderPage(props: PageProps<"/gallery/[folderId]">) {
  return (
    <PageTransition>
      <Link
        href="/gallery"
        transitionTypes={["nav-back"]}
        className={`mt-6 inline-block text-sm ${footerLinkClass}`}
      >
        ← All galleries
      </Link>
      <Suspense
        fallback={
          <ViewTransition exit="slide-down" default="none">
            <div>
              <FolderSkeleton />
            </div>
          </ViewTransition>
        }
      >
        <ViewTransition enter="slide-up" default="none">
          <div>
            <AllPhotos {...props} />
          </div>
        </ViewTransition>
      </Suspense>
    </PageTransition>
  );
}
