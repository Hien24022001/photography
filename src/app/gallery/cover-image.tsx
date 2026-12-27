"use client";

import { useState } from "react";

import { ApertureIcon } from "@/components/auth/ui";

/**
 * A cover photo that fades in once it has arrived. Until then it shows a quiet
 * pulsing panel, or a blurred `previewSrc` when a smaller copy is given.
 * Fills its (positioned) parent.
 */
export function CoverImage({
  src,
  previewSrc,
  className = "",
  whole = false,
}: {
  src: string;
  previewSrc?: string;
  className?: string;
  /** Show all of the photo, with `previewSrc` filling the space around it. */
  whole?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center motion-safe:animate-pulse">
          <ApertureIcon className="size-10 text-slate-400 dark:text-slate-600" />
        </div>
      )}
      {previewSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewSrc}
          alt=""
          className="absolute inset-0 h-full w-full scale-105 object-cover blur-lg"
        />
      )}
      {/* A plain img: the signed URL needs this browser's session cookie,
          which the next/image optimizer would not send. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        // The photo may have arrived before React was ready to hear onLoad.
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setLoaded(true);
        }}
        onLoad={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full transition duration-700 ${
          whole ? "object-contain" : "object-cover"
        } ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
      />
    </>
  );
}
