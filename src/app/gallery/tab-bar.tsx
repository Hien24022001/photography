import { useT } from "@/components/i18n/provider";

export type TabId = "all" | "workbook" | "edited";

export type Tab = {
  id: TabId;
  label: string;
  query: string;
  /** Shown as a badge. All has none: the header counts the photos. */
  count?: number;
};

const icons: Record<TabId, string> = {
  all: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  workbook:
    "M12 20s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 6.5a4.6 4.6 0 0 1 8 3.1C20 15.4 12 20 12 20Z",
  edited:
    "M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z",
};

function Icon({ path, className }: { path: string; className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={path} />
    </svg>
  );
}

/**
 * A bordered bar with the tabs and, when there is one, the zip download.
 */
export function TabBar({
  tabs,
  current,
  onOpen,
  zipHref,
}: {
  tabs: Tab[];
  current: TabId;
  onOpen: (query: string) => void;
  /** Left out when the open tab has nothing to download. */
  zipHref?: string;
}) {
  const index = tabs.findIndex((tab) => tab.id === current);
  const { folder: t } = useT();

  return (
    <div className="mt-6 flex flex-col gap-1.5 rounded-3xl border border-indigo-950 bg-indigo-950 p-1.5 shadow-lg shadow-indigo-950/25 sm:flex-row sm:items-center sm:justify-between sm:rounded-full dark:border-indigo-700">
      <nav aria-label={t.tabs} className="sm:min-w-96">
        {/* Equal columns, so the highlight can slide by its own width. */}
        <div className="relative grid auto-cols-fr grid-flow-col">
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 rounded-2xl bg-indigo-100 shadow-md motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out sm:rounded-full"
            style={{
              width: `${100 / tabs.length}%`,
              transform: `translateX(${index * 100}%)`,
            }}
          />
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-current={tab.id === current ? "page" : undefined}
              onClick={() => {
                if (tab.id !== current) onOpen(tab.query);
              }}
              // Icon over label on a phone, where three tabs share the width.
              className="relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-2 text-xs font-semibold text-indigo-100 transition-colors hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-300 aria-[current=page]:cursor-default aria-[current=page]:text-indigo-950 sm:flex-row sm:gap-2 sm:rounded-full sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Icon path={icons[tab.id]} className="size-4" />
              <span className="flex items-center gap-1.5">
                {tab.label}
                {tab.count !== undefined && (
                  <span className="rounded-full bg-current/15 px-1.5 text-xs tabular-nums">
                    {tab.count}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      </nav>
      {zipHref && (
        // Saved as a file by the server's headers. `download` keeps the page in
        // place if the server answers with an error instead.
        <a
          href={zipHref}
          download
          className="group flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-600/30 transition hover:shadow-lg hover:shadow-violet-600/50 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 sm:rounded-full"
        >
          <Icon
            path="M12 4v11m0 0-5-5m5 5 5-5M5 20h14"
            className="size-4 motion-safe:group-hover:animate-bounce"
          />
          {t.zip}
        </a>
      )}
    </div>
  );
}
