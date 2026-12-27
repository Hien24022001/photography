import Link from "next/link";

import { progressStep } from "@/lib/gallery/progress";
import { getT } from "@/lib/i18n/server";

/** Where the client's shoot stands, as three steps. */
async function Progress({ current }: { current: number }) {
  const { galleries: t } = await getT();
  return (
    <ol aria-label={t.progress} className="flex gap-2">
      {t.steps.map((step, i) => (
        <li
          key={step}
          aria-current={i === current ? "step" : undefined}
          className={`flex-1 border-t-4 pt-2 text-xs font-semibold sm:text-sm ${
            i <= current
              ? "border-indigo-600 text-indigo-950 dark:border-indigo-400 dark:text-indigo-100"
              : "border-slate-200 text-slate-400 dark:border-slate-800 dark:text-slate-500"
          }`}
        >
          {i < current && <span aria-hidden>✓ </span>}
          {step}
        </li>
      ))}
    </ol>
  );
}

// Fewer would leave a row that looks unfinished.
const MIN_THUMBS = 3;

/** With a folder's cover: its progress and a few more of its photos. */
export async function ShootDetails({
  folderId,
  picksCompleted,
  edited,
  thumbs,
}: {
  folderId: string;
  picksCompleted: boolean;
  edited: number;
  thumbs: string[];
}) {
  const { galleries: t } = await getT();
  return (
    <div className="space-y-4">
      <Progress current={progressStep({ picksCompleted, edited })} />
      {thumbs.length >= MIN_THUMBS && (
        // A taste of the shoot. One link for the row, not one per photo.
        <Link
          href={`/gallery/${folderId}`}
          transitionTypes={["nav-forward"]}
          aria-label={t.seeAll}
          className="grid auto-cols-fr grid-flow-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 sm:gap-3"
        >
          {thumbs.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className="aspect-square w-full rounded-xl bg-slate-200 object-cover transition hover:brightness-110 dark:bg-slate-800"
            />
          ))}
        </Link>
      )}
    </div>
  );
}
