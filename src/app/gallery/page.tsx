import Link from "next/link";
import { Suspense, ViewTransition } from "react";

import { requireUser } from "@/lib/auth/guards";
import { getMappedFolders } from "@/lib/drive/access";
import {
  listEditedImagesCached,
  listFolderImagesCached,
} from "@/lib/drive/cache";
import { signedImagePath } from "@/lib/drive/signed-url";
import { getFavoriteIds } from "@/lib/favorites/store";
import { matchEdits } from "@/lib/gallery/match";
import type { Dictionary } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";

import { CoverImage } from "./cover-image";
import { GalleryIntro } from "./gallery-intro";
import { PageTransition, Skeleton } from "./motion";
import { ShootDetails } from "./shoot-details";

export async function generateMetadata() {
  return { title: (await getT()).titles.gallery };
}

const gridClass = "mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

// Fewer than three folders would leave a gap on the right, so they stretch.
function layoutFor(count: number) {
  if (count === 1) {
    return {
      grid: "mt-10",
      card: "h-[min(28rem,75svh)] sm:h-[min(32rem,75svh)]",
    };
  }
  if (count === 2) {
    return {
      grid: "mt-10 grid gap-6 sm:grid-cols-2",
      card: "aspect-[4/5] lg:aspect-[4/3]",
    };
  }
  return { grid: gridClass, card: "aspect-[4/5]" };
}

// Photos in the row under a cover, after the cover itself.
const STRIP_PHOTOS = 5;

type Folder = { id: string; name: string; picksCompletedAt: Date | null };

/**
 * What a folder's card shows. A folder Drive can't list still gets a card,
 * with no photo and no numbers.
 */
async function getShoot(
  userId: string,
  folderId: string,
  favoriteIds: Set<string>,
  size: "thumb" | "cover",
) {
  const { count } = await getT();
  try {
    const [images, editedImages] = await Promise.all([
      listFolderImagesCached(folderId),
      listEditedImagesCached(folderId),
    ]);
    const first = images[0]?.id;
    // Edits with no original are hidden from the client, so not counted.
    const edited = [...matchEdits(images, editedImages).values()].filter(
      (match) => !match.mismatch,
    ).length;
    const picks = images.filter((image) => favoriteIds.has(image.id)).length;

    return {
      src: first ? signedImagePath(userId, first, size) : null,
      // The small copy: fills in behind the whole photo.
      previewSrc: first ? signedImagePath(userId, first, "thumb") : undefined,
      vertical: images[0]?.orientation === "vertical",
      thumbs: images
        .slice(1, 1 + STRIP_PHOTOS)
        .map((image) => signedImagePath(userId, image.id, "thumb")),
      edited,
      summary: [
        count.photos(images.length),
        picks > 0 && count.picks(picks),
        edited > 0 && count.edited(edited),
      ]
        .filter(Boolean)
        .join(" · "),
    };
  } catch (e) {
    console.error("Gallery cover unavailable:", e);
    return null;
  }
}

/** The card's button: what the client can do next. */
function nextAction(
  folder: Folder,
  edited: number | undefined,
  { galleries: t }: Dictionary,
) {
  const href = `/gallery/${folder.id}`;
  if (edited) return { href: `${href}?tab=edited`, label: t.seeEdits };
  if (edited === 0 && !folder.picksCompletedAt) {
    return { href, label: t.choose };
  }
  return { href, label: t.view };
}

async function FolderCard({
  userId,
  folder,
  shape,
  favoriteIds,
}: {
  userId: string;
  folder: Folder;
  shape: string;
  favoriteIds: Set<string>;
}) {
  const shoot = await getShoot(userId, folder.id, favoriteIds, "thumb");
  const action = nextAction(folder, shoot?.edited, await getT());

  const card = (
    <Link
      href={action.href}
      transitionTypes={["nav-forward"]}
      className={`group relative block ${shape} overflow-hidden rounded-3xl bg-slate-200 dark:bg-slate-800 shadow-lg shadow-slate-900/10 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-indigo-600/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600`}
    >
      {shoot?.src && (
        <CoverImage
          src={shoot.src}
          previewSrc={shoot.vertical ? undefined : shoot.previewSrc}
          whole={!shoot.vertical}
          className="motion-safe:group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        {shoot && (
          <p className="text-xs font-medium uppercase tracking-widest text-white/70">
            {shoot.summary}
          </p>
        )}
        <h2 className="mt-1 break-words text-2xl font-semibold tracking-tight">
          {folder.name}
        </h2>
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-white/90">
          {action.label}
          <span
            aria-hidden
            className="transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </p>
      </div>
    </Link>
  );

  return (
    <>
      {card}
      {shoot && (
        <div className="mt-4">
          <ShootDetails
            folderId={folder.id}
            picksCompleted={!!folder.picksCompletedAt}
            edited={shoot.edited}
            thumbs={shoot.thumbs}
          />
        </div>
      )}
    </>
  );
}

/**
 * The only folder: its first photo, uncropped, beside everything about it. A
 * wide photo gets the larger share of the row, a tall one the smaller.
 */
async function FeaturedFolder({
  userId,
  folder,
  favoriteIds,
}: {
  userId: string;
  folder: Folder;
  favoriteIds: Set<string>;
}) {
  const shoot = await getShoot(userId, folder.id, favoriteIds, "cover");
  const action = nextAction(folder, shoot?.edited, await getT());

  return (
    <div
      className={`grid items-center gap-6 rounded-3xl border border-slate-300 bg-white p-3 shadow-xl shadow-slate-900/10 sm:p-4 lg:gap-10 dark:border-slate-700 dark:bg-slate-900 ${
        shoot?.vertical ? "lg:grid-cols-[2fr_3fr]" : "lg:grid-cols-[3fr_2fr]"
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-800 ${
          shoot?.vertical
            ? // Kept narrow while stacked, or it would be taller than the screen.
              "mx-auto aspect-[2/3] w-full max-w-sm lg:max-w-none"
            : "aspect-[3/2]"
        }`}
      >
        {shoot?.src && (
          <CoverImage src={shoot.src} previewSrc={shoot.previewSrc} whole />
        )}
      </div>
      <div className="min-w-0 space-y-6 p-2 sm:p-4 lg:pl-0">
        <div>
          {shoot && (
            <p className="text-xs font-semibold tracking-widest text-indigo-600 uppercase dark:text-indigo-400">
              {shoot.summary}
            </p>
          )}
          <h2 className="mt-2 text-3xl font-semibold tracking-tight break-words text-slate-900 dark:text-white">
            {folder.name}
          </h2>
          <Link
            href={action.href}
            transitionTypes={["nav-forward"]}
            className="group mt-4 inline-flex items-center gap-2 rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:shadow-lg hover:shadow-indigo-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {action.label}
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>
        {shoot && (
          <ShootDetails
            folderId={folder.id}
            picksCompleted={!!folder.picksCompletedAt}
            edited={shoot.edited}
            thumbs={shoot.thumbs}
          />
        )}
      </div>
    </div>
  );
}

// Reading the session is request-time work, so it sits behind Suspense and the
// shell around it can still be prerendered (Cache Components).
async function FolderList() {
  const user = await requireUser();
  // Only this user's mappings, so no other client's folder can appear here.
  const [folders, favoriteIds] = await Promise.all([
    getMappedFolders(user.id),
    getFavoriteIds(user.id),
  ]);
  const layout = layoutFor(folders.length);
  const t = await getT();

  return (
    <>
      {folders.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {t.galleries.empty}
        </p>
      ) : (
        <ul className={layout.grid}>
          {folders.map((f) => (
            <li key={f.id}>
              {/* Each card arrives on its own, so one slow folder doesn't
                  hold back the rest. */}
              <Suspense
                fallback={<Skeleton className={`${layout.card} rounded-3xl`} />}
              >
                {folders.length === 1 ? (
                  <FeaturedFolder
                    userId={user.id}
                    folder={f}
                    favoriteIds={favoriteIds}
                  />
                ) : (
                  <FolderCard
                    userId={user.id}
                    folder={f}
                    shape={layout.card}
                    favoriteIds={favoriteIds}
                  />
                )}
              </Suspense>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden>
      {/* One wide block: the folder count, and so the layout, isn't known yet. */}
      <Skeleton className="mt-10 h-[min(28rem,75svh)] rounded-3xl sm:h-[min(32rem,75svh)]" />
    </div>
  );
}

export default function GalleryPage() {
  return (
    <PageTransition>
      <GalleryIntro />
      <Suspense
        fallback={
          <ViewTransition exit="slide-down" default="none">
            <div>
              <ListSkeleton />
            </div>
          </ViewTransition>
        }
      >
        <ViewTransition enter="slide-up" default="none">
          <div>
            <FolderList />
          </div>
        </ViewTransition>
      </Suspense>
    </PageTransition>
  );
}
