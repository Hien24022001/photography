// How the photos in the little stack lie on each other, bottom one first.
const stackTilts = ["-rotate-12 -translate-x-2", "rotate-12 translate-x-2", ""];

export type Stat = {
  count: number;
  one: string;
  many: string;
};

/**
 * The top of a folder's page: a few of its photos in a small stack, its name,
 * and what is in it.
 */
export function GalleryHeader({
  name,
  thumbs,
  stats,
  children,
}: {
  name: string;
  /** The first few photos, for the stack. */
  thumbs: string[];
  stats: Stat[];
  /** Sits at the far end; on a phone, on its own line. */
  children?: React.ReactNode;
}) {
  return (
    <header className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4 sm:gap-x-8">
      {thumbs.length > 0 && (
        <div aria-hidden className="relative ml-2 size-16 shrink-0 sm:size-24">
          {thumbs
            .slice(0, stackTilts.length)
            // Reversed, so the first photo lies on top.
            .reverse()
            .map((src, i, stack) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt=""
                className={`absolute inset-0 size-full rounded-lg border-2 border-white bg-slate-200 object-cover shadow-md shadow-slate-900/20 sm:border-4 dark:border-slate-800 dark:bg-slate-800 ${stackTilts[i + stackTilts.length - stack.length]}`}
              />
            ))}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="break-words text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          {name}
        </h1>
        <ul className="mt-3 flex flex-wrap gap-2">
          {stats.map((stat) => (
            <li
              key={stat.one}
              className="rounded-full border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <span className="font-bold tabular-nums">{stat.count}</span>{" "}
              {stat.count === 1 ? stat.one : stat.many}
            </li>
          ))}
        </ul>
      </div>
      {/* A whole line on a phone, or it squeezes the name beside it. */}
      {children && <div className="basis-full sm:basis-auto">{children}</div>}
    </header>
  );
}
