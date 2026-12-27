// How the photos in the little stack lie on each other, bottom one first.
const stackTilts = ["-rotate-12 -translate-x-2", "rotate-12 translate-x-2", ""];

export type Stat = {
  /** The tab this number leads to. */
  query: string;
  count: number;
  one: string;
  many: string;
};

/**
 * The top of a folder's page: a few of its photos in a small stack, its name,
 * and what is in it. Each number opens the tab it counts.
 */
export function GalleryHeader({
  name,
  thumbs,
  stats,
  onOpen,
}: {
  name: string;
  /** The first few photos, for the stack. */
  thumbs: string[];
  stats: Stat[];
  onOpen: (query: string) => void;
}) {
  return (
    <header className="mt-4 flex items-center gap-6 sm:gap-8">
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
      <div className="min-w-0">
        <h1 className="break-words text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          {name}
        </h1>
        <ul className="mt-3 flex flex-wrap gap-2">
          {stats.map((stat) => (
            <li key={stat.one}>
              <button
                type="button"
                onClick={() => onOpen(stat.query)}
                className="cursor-pointer rounded-full bg-white px-3 py-1 text-sm text-slate-600 shadow-sm ring-1 ring-slate-900/10 transition hover:ring-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-slate-900 dark:text-slate-300 dark:ring-white/10 dark:hover:ring-indigo-400"
              >
                <span className="font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {stat.count}
                </span>{" "}
                {stat.count === 1 ? stat.one : stat.many}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
