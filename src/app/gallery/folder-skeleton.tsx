"use client";

import { useT } from "@/components/i18n/provider";

import { Masonry } from "./masonry";
import { Skeleton } from "./motion";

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

export function FolderSkeleton() {
  const t = useT();
  return (
    <div role="status" aria-label={t.folder.loading}>
      <div className="mt-4 flex items-center gap-6 sm:gap-8">
        <Skeleton className="ml-2 size-16 rounded-lg sm:size-24" />
        <div>
          <Skeleton className="h-9 w-48 rounded-full sm:h-10 sm:w-72" />
          <Skeleton className="mt-3 h-7 w-56 rounded-full" />
        </div>
      </div>
      <Skeleton className="mt-6 h-16 rounded-3xl sm:h-14 sm:w-96 sm:rounded-full" />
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
