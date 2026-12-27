import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";

import { requireUser } from "@/lib/auth/guards";
import { countComments } from "@/lib/comments/store";
import { canViewFolder, getMappedFolders } from "@/lib/drive/access";
import {
  listEditedImagesCached,
  listFolderImagesCached,
} from "@/lib/drive/cache";
import { assertDriveId, type DriveImage } from "@/lib/drive/list";
import { signedImagePath } from "@/lib/drive/signed-url";
import { getFavoriteIds } from "@/lib/favorites/store";
import { matchEdits, type Mismatch } from "@/lib/gallery/match";

import { Masonry } from "../masonry";
import { PageTransition, Skeleton } from "../motion";
import { PhotoTabs } from "../photo-tabs";

export const metadata = { title: "Photos" };

// What the photographer is told about an edit with no original to compare with.
const warnings: Record<Mismatch, string> = {
  "no-original": "No original has this name",
  "several-originals": "Several originals have this name",
};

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

  const [folders, images, edited, favoriteIds] = await Promise.all([
    getMappedFolders(user.id),
    listFolderImagesCached(folderId),
    listEditedImagesCached(folderId),
    // Only clients have favorites; the photographer sees no hearts.
    user.role === "client" ? getFavoriteIds(user.id) : null,
  ]);
  const folder = folders.find((f) => f.id === folderId);
  const name = folder?.name ?? "Gallery";

  const toPhoto = (image: DriveImage) => ({
    id: image.id,
    name: image.name,
    orientation: image.orientation,
    thumbSrc: signedImagePath(user.id, image.id, "thumb"),
    previewSrc: signedImagePath(user.id, image.id, "cover"),
    fullSrc: signedImagePath(user.id, image.id, "full"),
  });
  const photos = images.map(toPhoto);
  // Shows which edits have notes waiting inside.
  const commentCounts = await countComments(
    edited.map((image) => image.id),
    { readerId: user.id, everyone: user.role === "admin" },
  );
  const matches = matchEdits(images, edited);
  // An unmatched edit is a naming mistake only the photographer can fix: they
  // see it with a warning, and the client doesn't get it until it is renamed.
  const editedPhotos = edited.flatMap((image) => {
    const { originalId, mismatch } = matches.get(image.id)!;
    if (mismatch && user.role !== "admin") return [];
    return [
      {
        ...toPhoto(image),
        beforeSrc: originalId
          ? signedImagePath(user.id, originalId, "cover")
          : undefined,
        warning: mismatch ? warnings[mismatch] : undefined,
        commentsFor: image.id,
        commentCount: commentCounts.get(image.id),
      },
    ];
  });
  return (
    <PhotoTabs
      // Another folder starts over with its own hearts.
      key={folderId}
      folderId={folderId}
      name={name}
      picksCompleted={!!folder?.picksCompletedAt}
      photos={photos}
      editedPhotos={editedPhotos}
      favoriteIds={favoriteIds && [...favoriteIds]}
    />
  );
}

function FolderSkeleton() {
  return (
    <div role="status" aria-label="Loading photos">
      <div className="mt-4 flex items-center gap-6 sm:gap-8">
        <Skeleton className="ml-2 size-16 rounded-lg sm:size-24" />
        <div>
          <Skeleton className="h-9 w-48 rounded-full sm:h-10 sm:w-72" />
          <Skeleton className="mt-3 h-7 w-56 rounded-full" />
        </div>
      </div>
      <Skeleton className="mt-6 h-16 rounded-3xl sm:h-14 sm:w-96 sm:rounded-full" />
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
        All galleries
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
