import type { ReactNode } from "react";

import { LanguageSwitch } from "@/components/i18n/language-switch";

// Shared building blocks for the auth pages (login, change-password).
// No hooks here, so these work in both server and client components.

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function UserIcon() {
  return (
    <svg {...iconProps} className="size-5">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg {...iconProps} className="size-5">
      <rect x="4" y="11" width="16" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg {...iconProps} className="size-5">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

export function ApertureIcon({ className }: { className?: string }) {
  return (
    <svg {...iconProps} strokeWidth={1.6} className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="m14.3 8.5 4.9-.4M9.7 8.5 12 3M7.2 12 4.5 16.5M9.7 15.5l-3.6 3.3M14.3 15.5 12 21M16.8 12l2.7 4.5" />
    </svg>
  );
}

export const labelClass =
  "mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200";
export const inputBase =
  "h-12 w-full rounded-xl border bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition " +
  "placeholder:text-slate-400 focus:bg-white focus:ring-4 " +
  "dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900";
export const okBorder =
  "border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/15 " +
  "dark:border-slate-800 dark:hover:border-slate-700 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20";
export const errBorder =
  "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/70 dark:bg-rose-950/20";
export const leadingIcon =
  "pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400 transition-colors peer-focus:text-indigo-500 dark:text-slate-500";
export const submitClass =
  "flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none";

export function FieldErrors({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <ul id={id} role="alert" className="mt-2 space-y-1">
      {errors.map((e) => (
        <li
          key={e}
          className="flex items-center gap-2 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          <span aria-hidden className="w-3 text-center">
            ✕
          </span>
          {e}
        </li>
      ))}
    </ul>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

/** Centered page layout: backdrop, logo, heading and a card around the form. */
export function AuthShell({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 dark:bg-slate-950">
      {/* Soft decorative glow behind the card */}
      <div className="pointer-events-none absolute -top-32 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-600/20" />
      <div className="pointer-events-none absolute -bottom-40 right-0 size-[28rem] rounded-full bg-fuchsia-400/15 blur-3xl dark:bg-fuchsia-600/15" />

      <div className="absolute top-4 right-4">
        <LanguageSwitch />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30">
            <ApertureIcon className="size-6" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900/60 dark:shadow-black/30">
          {children}
        </div>

        {footer && (
          <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {footer}
          </div>
        )}
      </div>
    </main>
  );
}

export const footerLinkClass =
  "font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300";
