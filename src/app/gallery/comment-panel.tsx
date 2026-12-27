"use client";

import { useEffect, useRef, useState } from "react";

import { MAX_COMMENT_LENGTH, type Comment } from "@/lib/comments/constants";

// One tap writes a common request, ready to send or to add to.
const IDEAS = [
  { icon: "☀️", label: "Brighter", text: "Could you make it a bit brighter?" },
  { icon: "🔥", label: "Warmer", text: "Could the colors be warmer?" },
  { icon: "✨", label: "Retouch", text: "Could you soften the skin a little?" },
  { icon: "✂️", label: "Crop", text: "Could you crop it tighter?" },
  { icon: "😍", label: "Love it", text: "I love this one!" },
];

// Where the counter appears.
const NEARLY_FULL = MAX_COMMENT_LENGTH - 200;

/** The comments on one edited photo, with a box to write another. */
export function CommentPanel({
  photographer,
  imageId,
  name,
  thumbSrc,
  initialDraft,
  onDraftChange,
}: {
  /** Replying to the client, not asking for changes. */
  photographer: boolean;
  imageId: string;
  name: string;
  thumbSrc: string;
  initialDraft: string;
  onDraftChange: (text: string) => void;
}) {
  // Null until loaded.
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState(initialDraft);
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/comments?imageId=${imageId}`, { signal: abort.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then(setComments)
      .catch(() => {
        if (!abort.signal.aborted) setLoadFailed(true);
      });
    return () => abort.abort();
  }, [imageId, attempt]);

  // Keep the newest note in view.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [comments]);

  const input = useRef<HTMLTextAreaElement>(null);
  function addIdea(text: string) {
    if (sending) return;
    const next = draft.trim() ? `${draft.trimEnd()} ${text}` : text;
    write(next.slice(0, MAX_COMMENT_LENGTH));
    input.current?.focus();
  }

  function write(text: string) {
    setDraft(text);
    onDraftChange(text);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setSendFailed(false);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId, body: draft }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const comment: Comment = await res.json();
      setComments((list) => [...(list ?? []), comment]);
      write("");
    } catch {
      // The text stays in the box to send again.
      setSendFailed(true);
    }
    setSending(false);
  }

  return (
    // The outer layer is the card's thin gradient edge.
    <section
      aria-label="Comments"
      // Arrow keys move the text cursor here, not on to another photo.
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.stopPropagation();
        }
      }}
      className="m-2 flex h-3/5 min-h-0 shrink-0 rounded-3xl bg-linear-to-b from-indigo-400/70 via-white/10 to-fuchsia-400/60 p-px shadow-2xl shadow-indigo-950/60 motion-safe:animate-panel-in sm:ml-0 sm:h-auto sm:w-88"
    >
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[calc(var(--radius-3xl)-1px)] bg-slate-950/90 backdrop-blur-xl">
        {/* Soft colored light in the corners. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-fuchsia-600/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-16 size-56 rounded-full bg-indigo-600/25 blur-3xl"
        />

        <header className="relative flex items-center gap-3 border-b border-white/10 px-4 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbSrc}
            alt=""
            className="size-11 shrink-0 -rotate-6 rounded-md border-2 border-white object-cover shadow-lg"
          />
          <div className="min-w-0 flex-1">
            <h2 className="bg-linear-to-r from-indigo-300 via-violet-200 to-fuchsia-300 bg-clip-text text-base font-semibold text-transparent">
              Retouch notes
            </h2>
            <p className="truncate text-xs text-white/50">{name}</p>
          </div>
          {!!comments?.length && (
            <p className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-white/70">
              {comments.length} {comments.length === 1 ? "note" : "notes"}
            </p>
          )}
        </header>

        <div ref={list} className="relative min-h-0 flex-1 overflow-y-auto p-4">
          {loadFailed ? (
            <div className="flex min-h-full flex-col items-center justify-center gap-3 text-center text-sm text-white/70">
              <p>We couldn&apos;t load your notes.</p>
              <button
                type="button"
                className="cursor-pointer rounded-full bg-white px-4 py-1.5 font-semibold text-slate-900"
                onClick={() => {
                  setLoadFailed(false);
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </button>
            </div>
          ) : comments === null ? (
            <div role="status" aria-label="Loading notes" className="space-y-3">
              {["w-3/4", "w-1/2", "w-2/3"].map((width) => (
                <div
                  key={width}
                  className={`ml-auto h-12 rounded-2xl rounded-br-md bg-white/10 motion-safe:animate-pulse ${width}`}
                />
              ))}
            </div>
          ) : comments.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center text-center">
              {/* Two prints, fanned out. Left out where there's no room. */}
              <div
                aria-hidden
                className="relative mb-6 h-28 w-28 motion-safe:animate-float max-sm:hidden [@media(max-height:40rem)]:hidden"
              >
                <span className="absolute inset-2 -rotate-12 rounded-lg bg-linear-to-br from-indigo-500 to-violet-600 shadow-xl" />
                <span className="absolute inset-2 rotate-6 rounded-lg bg-white p-1.5 pb-5 shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumbSrc}
                    alt=""
                    className="h-full w-full rounded-sm object-cover"
                  />
                </span>
                <span className="absolute -right-1 -top-1 text-2xl">✨</span>
              </div>
              <p className="text-lg font-semibold">
                {photographer ? "No notes yet" : "What would make it perfect?"}
              </p>
              <p className="mt-1 max-w-60 text-sm text-white/55">
                {photographer
                  ? "Your client hasn't written about this one."
                  : "Tell your photographer what you'd change, or what you love."}
              </p>
            </div>
          ) : (
            // Pushed to the bottom, next to where they are written.
            <ul className="flex min-h-full flex-col justify-end gap-3">
              {comments.map((c) => (
                <li
                  key={c.id}
                  // Yours on the right, the other person's on the left.
                  className={`flex max-w-[85%] flex-col motion-safe:animate-note-in ${
                    c.author === null
                      ? "origin-bottom-right items-end self-end"
                      : "origin-bottom-left items-start self-start"
                  }`}
                >
                  <p
                    className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm shadow-lg shadow-indigo-950/50 [overflow-wrap:anywhere] ${
                      c.author === null
                        ? "rounded-br-md bg-linear-to-br from-indigo-600 to-fuchsia-600"
                        : "rounded-bl-md bg-white/12 ring-1 ring-white/10"
                    } ${c.earlier ? "opacity-55" : ""}`}
                  >
                    {c.body}
                  </p>
                  {c.earlier && (
                    <p className="mt-1 rounded-full border border-amber-300/40 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-200">
                      Earlier version
                    </p>
                  )}
                  <p className="mt-1 text-[0.7rem] text-white/40 [overflow-wrap:anywhere]">
                    {c.author ?? "You"} ·{" "}
                    {new Date(c.createdAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form onSubmit={send} className="relative flex flex-col gap-2 p-3">
          {/* Requests are the client's to make. */}
          <ul
            aria-label="Quick requests"
            hidden={photographer}
            className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] sm:flex-wrap [&[hidden]]:hidden"
          >
            {IDEAS.map((idea) => (
              <li key={idea.label} className="shrink-0">
                <button
                  type="button"
                  onClick={() => addIdea(idea.text)}
                  className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80 transition hover:border-violet-300/60 hover:bg-violet-500/25 hover:text-white focus-visible:outline-2 focus-visible:outline-white motion-safe:hover:-translate-y-0.5"
                >
                  <span aria-hidden>{idea.icon} </span>
                  {idea.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-end gap-2 rounded-2xl border border-white/15 bg-white/5 p-1.5 transition focus-within:border-violet-400 focus-within:bg-white/10 focus-within:shadow-lg focus-within:shadow-violet-600/25">
            <textarea
              ref={input}
              aria-label="Your comment"
              placeholder={photographer ? "Write a reply…" : "Write a note…"}
              rows={2}
              maxLength={MAX_COMMENT_LENGTH}
              value={draft}
              readOnly={sending}
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                // Enter alone starts a new line.
                if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }}
              className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1 text-base outline-none placeholder:text-white/35 sm:text-sm"
            />
            <button
              type="submit"
              aria-label={sending ? "Sending" : "Send"}
              title="Send (Ctrl+Enter)"
              disabled={!draft.trim() || sending || comments === null}
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-fuchsia-500 shadow-lg shadow-fuchsia-600/30 transition focus-visible:outline-2 focus-visible:outline-white enabled:hover:scale-110 enabled:active:scale-95 disabled:cursor-default disabled:from-white/10 disabled:to-white/10 disabled:text-white/40 disabled:shadow-none"
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`size-5 ${sending ? "motion-safe:animate-pulse" : ""}`}
              >
                <path d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z" />
              </svg>
            </button>
          </div>
          <div className="flex justify-between gap-2 px-1 text-xs empty:hidden">
            <p role="status" className="text-rose-300 empty:hidden">
              {sendFailed && "Not sent. Try again."}
            </p>
            {draft.length > NEARLY_FULL && (
              <p className="ml-auto tabular-nums text-white/50">
                {draft.length}/{MAX_COMMENT_LENGTH}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
