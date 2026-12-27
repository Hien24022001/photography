import { useT } from "@/components/i18n/provider";

/**
 * Saves a photo's original file. The server checks access and names the file;
 * the look comes from where the link sits.
 */
export function DownloadLink({
  name,
  fullSrc,
  className,
}: {
  name: string;
  /** Signed link to the original. */
  fullSrc: string;
  className: string;
}) {
  const { folder: t } = useT();
  return (
    <a
      href={`${fullSrc}&download=1`}
      download={name}
      aria-label={t.download(name)}
      title={t.downloadTitle}
      className={className}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5"
      >
        <path d="M12 4v11m0 0-5-5m5 5 5-5M5 20h14" />
      </svg>
    </a>
  );
}
