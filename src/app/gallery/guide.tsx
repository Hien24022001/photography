"use client";

import { useEffect, useRef } from "react";

// Remembered in this browser, so the guide only opens by itself once.
const SEEN_KEY = "gallery-guide-seen";

const steps = [
  {
    title: "Pick your favorites",
    text: "In All, tap the heart on each photo you love. Your picks are saved in Workbook. When you're done, complete your picks there.",
  },
  {
    title: "Review your edits",
    text: "Finished photos appear in Edited. Open one and choose Before / after to compare it with the original.",
  },
  {
    title: "Ask for changes",
    text: "Open an edited photo and write a note to your photographer. Replies show up in the same place.",
  },
  {
    title: "Download",
    text: "Use the arrow on any photo to save it, or Download all as zip in Workbook and Edited.",
  },
];

/**
 * "How it works": a short dialog on what a client can do with their photos.
 * It opens by itself on the first visit.
 */
export function Guide() {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // Storage can be blocked. Then the button is the only way in, rather than
    // the guide opening on every visit.
    try {
      if (!localStorage.getItem(SEEN_KEY)) dialog.current?.showModal();
    } catch {}
    // Next.js keeps a page you've left mounted but hidden: close the dialog then.
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-indigo-300 bg-white py-2 pr-4 pl-2.5 text-sm font-semibold text-indigo-950 transition hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-100 dark:hover:bg-indigo-950"
      >
        <span
          aria-hidden
          className="flex size-6 items-center justify-center rounded-full bg-indigo-950 text-xs text-white dark:bg-indigo-700"
        >
          ?
        </span>
        How it works
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="guide-title"
        // Marked on closing, not on opening: in development React runs the
        // effect twice, and the second run has to find it still unseen.
        onClose={() => {
          try {
            localStorage.setItem(SEEN_KEY, "1");
          } catch {}
        }}
        // A click on the backdrop lands on the dialog itself.
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto max-h-[85svh] w-[min(28rem,calc(100%-2rem))] rounded-3xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:bg-slate-900 dark:text-white"
      >
        <div className="p-6 sm:p-8">
          <h2
            id="guide-title"
            className="text-2xl font-semibold tracking-tight"
          >
            How it works
          </h2>
          <ol className="mt-5 space-y-4">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span
                  aria-hidden
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-950"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <form method="dialog" className="mt-6">
            <button className="w-full cursor-pointer rounded-full bg-indigo-950 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-700 dark:hover:bg-indigo-600">
              Got it
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
