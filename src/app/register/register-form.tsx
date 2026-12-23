"use client";

import { useActionState, useState } from "react";

import {
  EyeIcon,
  FieldErrors,
  LockIcon,
  Spinner,
  UserIcon,
  errBorder,
  inputBase,
  labelClass,
  leadingIcon,
  okBorder,
  submitClass,
} from "@/components/auth/ui";
import { PASSWORD_MAX_LENGTH, PASSWORD_RULES } from "@/lib/auth/validation";

import { register } from "./actions";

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

      {state?.formError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {state.formError}
        </p>
      )}

      {state?.success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
        >
          {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className={submitClass}>
        {pending && <Spinner />}
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
