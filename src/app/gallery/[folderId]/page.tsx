import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";

import { footerLinkClass } from "@/components/auth/ui";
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
  const name = folders.find((f) => f.id === folderId)?.name ?? "Gallery";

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
      <PhotoTabs
        // Another folder starts over with its own hearts.
        key={folderId}
        folderId={folderId}
        photos={photos}
        editedPhotos={editedPhotos}
        favoriteIds={favoriteIds && [...favoriteIds]}
      />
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
