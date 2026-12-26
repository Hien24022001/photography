import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";

import { footerLinkClass } from "@/components/auth/ui";
import { requireUser } from "@/lib/auth/guards";
import { canViewFolder, getMappedFolders } from "@/lib/drive/access";
import { listFolderImagesCached } from "@/lib/drive/cache";
import { assertDriveId } from "@/lib/drive/list";
import { signedImagePath } from "@/lib/drive/signed-url";
import { getFavoriteIds } from "@/lib/favorites/store";

import { FavoriteButton } from "../favorite-button";
import { Masonry } from "../masonry";
import { PageTransition, Skeleton } from "../motion";
import { PhotoButton, PhotoViewer } from "../photo-viewer";

export const metadata = { title: "All photos" };

// The first rows are on screen right away, so they load at once. The rest wait
// until the visitor scrolls near them.
const EAGER_PHOTOS = 8;

// Stand-in shapes while the real ones are still unknown.
const skeletonShapes = [
  "horizontal",
  "vertical",
  "horizontal",
  "horizontal",
  "vertical",
  "horizontal",
  "horizontal",
  "vertical",
] as const;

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

  const [folders, images, favoriteIds] = await Promise.all([
    getMappedFolders(user.id),
    listFolderImagesCached(folderId),
    // Only clients have favorites; the photographer sees no hearts.
    user.role === "client" ? getFavoriteIds(user.id) : null,
  ]);
  const name = folders.find((f) => f.id === folderId)?.name ?? "Gallery";

  const photos = images.map((image) => ({
    id: image.id,
    name: image.name,
    orientation: image.orientation,
    thumbSrc: signedImagePath(user.id, image.id, "thumb"),
    previewSrc: signedImagePath(user.id, image.id, "cover"),
    fullSrc: signedImagePath(user.id, image.id, "full"),
  }));
  const cover = photos[0]?.thumbSrc;

  return (
    <>
      <div className="relative mt-4 overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-5 py-7 text-white shadow-xl shadow-slate-900/15 sm:px-10 sm:py-16">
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
          <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight sm:mt-3 sm:text-5xl">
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
        <div className="mt-6">
          <PhotoViewer photos={photos}>
            <Masonry
              tiles={photos.map((photo, i) => ({
                key: photo.id,
                orientation: photo.orientation,
                content: (
                  <div className="relative h-full w-full bg-white p-1 shadow-md shadow-slate-900/10 transition duration-300 hover:shadow-xl motion-safe:hover:-translate-y-1 sm:p-3 dark:bg-slate-800">
                    <PhotoButton index={i} label={photo.name}>
                      {/* A plain img: the signed URL needs this browser's
                          session cookie, which the next/image optimizer would
                          not send. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.thumbSrc}
                        alt={photo.name}
                        loading={i < EAGER_PHOTOS ? "eager" : "lazy"}
                        decoding="async"
                        className="h-full w-full bg-slate-100 object-cover dark:bg-slate-900"
                      />
                    </PhotoButton>
                    {favoriteIds && (
                      <FavoriteButton
                        fileId={photo.id}
                        name={photo.name}
                        saved={favoriteIds.has(photo.id)}
                      />
                    )}
                  </div>
                ),
              }))}
            />
          </PhotoViewer>
        </div>
      )}
    </>
  );
}

function FolderSkeleton() {
  return (
    <div role="status" aria-label="Loading photos">
      <Skeleton className="mt-4 h-32 rounded-3xl sm:h-56" />
      <Skeleton className="mt-6 h-9 w-20 rounded-full" />
      <div className="mt-6">
        <Masonry
          tiles={skeletonShapes.map((orientation, i) => ({
            key: String(i),
            orientation,
            content: <Skeleton className="h-full w-full" />,
          }))}
        />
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
        className={`mt-4 inline-block py-2 text-sm ${footerLinkClass}`}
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
