"use client";

import { useActionState, useState } from "react";

import { PASSWORD_MAX_LENGTH, PASSWORD_RULES } from "@/lib/auth/validation";

import { register } from "./actions";

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function UserIcon() {
  return (
    <svg {...iconProps} className="size-5">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg {...iconProps} className="size-5">
      <rect x="4" y="11" width="16" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg {...iconProps} className="size-5">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

const labelClass =
  "mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200";
const inputBase =
  "h-12 w-full rounded-xl border bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition " +
  "placeholder:text-slate-400 focus:bg-white focus:ring-4 " +
  "dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900";
const okBorder =
  "border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/15 " +
  "dark:border-slate-800 dark:hover:border-slate-700 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20";
const errBorder =
  "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/70 dark:bg-rose-950/20";
const leadingIcon =
  "pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400 transition-colors peer-focus:text-indigo-500 dark:text-slate-500";

function FieldErrors({ id, errors }: { id: string; errors?: string[] }) {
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

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");

  const usernameErrors = state?.errors?.username;
  const passwordErrors = state?.errors?.password;
  const metCount = PASSWORD_RULES.filter((r) => r.test(password)).length;

  return (
    // React resets the form after each submit; keep our password state in sync.
    <form
      action={action}
      onReset={() => setPassword("")}
      noValidate
      className="space-y-6"
    >
      <div>
        <label htmlFor="username" className={labelClass}>
          Username
        </label>
        <div className="relative">
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            placeholder="e.g. jane.smith"
            // Re-filled from the server response, since React resets the form.
            defaultValue={state?.values?.username ?? ""}
            aria-invalid={!!usernameErrors}
            aria-describedby={usernameErrors ? "username-errors" : undefined}
            className={`peer ${inputBase} ${usernameErrors ? errBorder : okBorder}`}
          />
          <span className={leadingIcon}>
            <UserIcon />
          </span>
        </div>
        <FieldErrors id="username-errors" errors={usernameErrors} />
      </div>

      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="Create a strong password"
            maxLength={PASSWORD_MAX_LENGTH}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!passwordErrors}
            aria-describedby="password-hint"
            className={`peer ${inputBase} pr-12 ${passwordErrors ? errBorder : okBorder}`}
          />
          <span className={leadingIcon}>
            <LockIcon />
          </span>
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-r-xl text-slate-400 transition-colors hover:text-indigo-600 dark:text-slate-500 dark:hover:text-indigo-400"
          >
            <EyeIcon off={showPassword} />
          </button>
        </div>

        {/* Strength meter: one segment per rule met. */}
        <div aria-hidden className="mt-3 grid grid-cols-5 gap-1.5">
          {PASSWORD_RULES.map((rule, i) => (
            <span
              key={rule.id}
              className={`h-1.5 rounded-full transition-colors ${
                i < metCount
                  ? metCount <= 2
                    ? "bg-rose-400"
                    : metCount <= 4
                      ? "bg-amber-400"
                      : "bg-emerald-500"
                  : "bg-slate-200 dark:bg-slate-800"
              }`}
            />
          ))}
        </div>

        <ul id="password-hint" className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(password);
            // After a failed submit the field is cleared, so flag unmet rules.
            const failed = !met && !!passwordErrors?.includes(rule.label);
            return (
              <li
                key={rule.id}
                className={`flex items-center gap-2 text-xs transition-colors ${
                  met
                    ? "font-medium text-emerald-600 dark:text-emerald-400"
                    : failed
                      ? "font-medium text-rose-600 dark:text-rose-400"
                      : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <span
                  aria-hidden
                  className={`flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    met
                      ? "bg-emerald-100 dark:bg-emerald-500/20"
                      : failed
                        ? "bg-rose-100 dark:bg-rose-500/20"
                        : "bg-slate-100 dark:bg-slate-800"
                  }`}
                >
                  {met ? "✓" : failed ? "✕" : ""}
                </span>
                {rule.label}
                <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {state?.success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
      >
        {pending && (
          <span
            aria-hidden
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
