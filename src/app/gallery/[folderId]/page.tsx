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
import { getT } from "@/lib/i18n/server";

import { BackLink } from "../back-link";
import { FolderSkeleton } from "../folder-skeleton";
import { PageTransition } from "../motion";
import { PhotoTabs } from "../photo-tabs";

export async function generateMetadata() {
  return { title: (await getT()).titles.photos };
}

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
  const { folder: t } = await getT();
  const name = folder?.name ?? t.fallbackName;
  // What the photographer is told about an edit with nothing to compare with.
  const warnings: Record<Mismatch, string> = {
    "no-original": t.noOriginal,
    "several-originals": t.severalOriginals,
  };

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

export default function FolderPage(props: PageProps<"/gallery/[folderId]">) {
  return (
    <PageTransition>
      <BackLink />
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
