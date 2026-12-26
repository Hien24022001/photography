import Link from "next/link";
import { Suspense, ViewTransition } from "react";

import { requireUser } from "@/lib/auth/guards";
import { getMappedFolders } from "@/lib/drive/access";
import { listFolderImagesCached } from "@/lib/drive/cache";
import { signedImagePath } from "@/lib/drive/signed-url";

import { PageTransition, Skeleton } from "./motion";

export const metadata = { title: "Your gallery" };

const gridClass = "mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

// Fewer than three folders would leave a gap on the right, so they stretch.
function layoutFor(count: number) {
  if (count === 1) {
    return { grid: "mt-10", card: "h-[28rem] sm:h-[32rem]" };
  }
  if (count === 2) {
    return {
      grid: "mt-10 grid gap-6 sm:grid-cols-2",
      card: "aspect-[4/5] lg:aspect-[4/3]",
    };
  }
  return { grid: gridClass, card: "aspect-[4/5]" };
}

/** First photo and the count. A folder Drive can't list still gets a card. */
async function getCover(
  userId: string,
  folderId: string,
  size: "thumb" | "cover",
) {
  try {
    const images = await listFolderImagesCached(folderId);
    return {
      src: images[0] ? signedImagePath(userId, images[0].id, size) : null,
      count: images.length,
    };
  } catch (e) {
    console.error("Gallery cover unavailable:", e);
    return { src: null, count: null };
  }
}

async function FolderCard({
  userId,
  folder,
  shape,
}: {
  userId: string;
  folder: { id: string; name: string };
  shape: string;
}) {
  const { src, count } = await getCover(userId, folder.id, "thumb");

  return (
    <Link
      href={`/gallery/${folder.id}`}
      transitionTypes={["nav-forward"]}
      className={`group relative block ${shape} overflow-hidden rounded-3xl bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-lg shadow-slate-900/10 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-indigo-600/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600`}
    >
      {src && (
        // A plain img: the signed URL needs this browser's session cookie,
        // which the next/image optimizer would not send.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-700 motion-safe:group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        {count !== null && (
          <p className="text-xs font-medium uppercase tracking-widest text-white/70">
            {count} {count === 1 ? "photo" : "photos"}
          </p>
        )}
        <h2 className="mt-1 break-words text-2xl font-semibold tracking-tight">
          {folder.name}
        </h2>
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-white/90">
          View photos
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
}

/** The only folder: its first photo full width, with the name on a card. */
async function FeaturedFolder({
  userId,
  folder,
}: {
  userId: string;
  folder: { id: string; name: string };
}) {
  const { src, count } = await getCover(userId, folder.id, "cover");

  return (
    <div className="relative h-[28rem] overflow-hidden rounded-3xl bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-xl shadow-slate-900/15 sm:h-[32rem]">
      {src && (
        // A plain img, for the same reason as in FolderCard.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {/* The card carries its own background, so the photo needs no dimming
          and the text stays readable over any picture. */}
      <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/85 p-5 shadow-lg backdrop-blur-md sm:inset-x-auto sm:bottom-6 sm:left-6 sm:min-w-96 sm:gap-10 sm:p-6 dark:bg-slate-900/80">
        <div className="min-w-0">
          {count !== null && (
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              {count} {count === 1 ? "photo" : "photos"}
            </p>
          )}
          <h2 className="mt-1 break-words text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {folder.name}
          </h2>
        </div>
        <Link
          href={`/gallery/${folder.id}`}
          transitionTypes={["nav-forward"]}
          className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:shadow-lg hover:shadow-indigo-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          View photos
          <span
            aria-hidden
            className="transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>
    </div>
  );
}

// Reading the session is request-time work, so it sits behind Suspense and the
// shell around it can still be prerendered (Cache Components).
async function FolderList() {
  const user = await requireUser();
  // Only this user's mappings, so no other client's folder can appear here.
  const folders = await getMappedFolders(user.id);
  const layout = layoutFor(folders.length);

  return (
    <>
      <p className="mt-3 break-all text-sm text-slate-500 dark:text-slate-400">
        Signed in as {user.email}
      </p>
      {folders.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          There are no galleries for you yet. Your photographer will add your
          shoot here.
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
                  <FeaturedFolder userId={user.id} folder={f} />
                ) : (
                  <FolderCard
                    userId={user.id}
                    folder={f}
                    shape={layout.card}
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
      <Skeleton className="mt-3 h-5 w-56 rounded-full" />
      {/* One wide block: the folder count, and so the layout, isn't known yet. */}
      <Skeleton className="mt-10 h-[28rem] rounded-3xl sm:h-[32rem]" />
    </div>
  );
}

export default function GalleryPage() {
  return (
    <PageTransition>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
        Your private collection
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
        Your{" "}
        <span className="bg-linear-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-transparent">
          gallery
        </span>
      </h1>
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
