import { useT } from "@/components/i18n/provider";

/** The heart on a photo. */
export function FavoriteButton({
  name,
  on,
  failed,
  onToggle,
}: {
  name: string;
  on: boolean;
  failed: boolean;
  onToggle: () => void;
}) {
  const { folder: t } = useT();
  return (
    <div className="flex items-center gap-1">
      <p
        role="status"
        className="rounded-full bg-slate-950/70 text-xs font-semibold text-white not-empty:px-2 not-empty:py-1"
      >
        {failed && t.notSaved}
      </p>
      <button
        type="button"
        aria-label={t.favorite(name)}
        aria-pressed={on}
        onClick={onToggle}
        className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-slate-950/45 text-white shadow-md shadow-slate-950/40 transition hover:bg-slate-950/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 aria-pressed:text-rose-500 aria-pressed:bg-white/90 aria-pressed:hover:bg-white"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill={on ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          className="size-5"
        >
          <path d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.2-8.5 11.2-8.5 11.2Z" />
        </svg>
      </button>
    </div>
  );
}
