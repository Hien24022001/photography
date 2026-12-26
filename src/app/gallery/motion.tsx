import { ViewTransition } from "react";

const directional = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
};

/**
 * Slides a page in and out, by the direction its links declare. Goes in each
 * page, not the layout: a layout stays mounted, so it never enters or exits.
 * The animations are in globals.css.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={directional} exit={directional} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

/** A grey, pulsing placeholder block. */
export function Skeleton({ className }: { className: string }) {
  return (
    <div
      className={`motion-safe:animate-pulse bg-slate-200/80 dark:bg-slate-800 ${className}`}
    />
  );
}
