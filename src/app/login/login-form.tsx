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

import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const [showPassword, setShowPassword] = useState(false);

  const usernameErrors = state?.errors?.username;
  const passwordErrors = state?.errors?.password;

  return (
    <form action={action} noValidate className="space-y-6">
      {state?.message && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {state.message}
        </p>
      )}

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
            placeholder="Your username"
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
            autoComplete="current-password"
            required
            placeholder="Your password"
            aria-invalid={!!passwordErrors}
            aria-describedby={passwordErrors ? "password-errors" : undefined}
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
        <FieldErrors id="password-errors" errors={passwordErrors} />
      </div>

      <button type="submit" disabled={pending} className={submitClass}>
        {pending && <Spinner />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
