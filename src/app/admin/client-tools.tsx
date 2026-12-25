"use client";

import { useActionState } from "react";

import {
  inputBase,
  labelClass,
  okBorder,
  submitClass,
} from "@/components/auth/ui";

import { createClient, type CreateClientState } from "./actions";

const errorClass =
  "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300";
const noticeClass =
  "space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300";

// Opens the photographer's own mail app with the login details filled in.
// Fallback for when no email provider is configured.
function mailtoLink(email: string, password: string) {
  const origin = window.location.origin;
  const body = [
    "Hello,",
    "",
    "Your photo gallery is ready.",
    "",
    `Sign in at: ${origin}/login`,
    `Email: ${email}`,
    `Temporary password: ${password}`,
    "",
    "You'll be asked to choose your own password the first time you sign in.",
  ].join("\n");
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    "Your photo gallery login",
  )}&body=${encodeURIComponent(body)}`;
}

export function ClientTools() {
  const [state, action, pending] = useActionState<CreateClientState, FormData>(
    createClient,
    undefined,
  );

  return (
    <form action={action} className="space-y-3">
      <label htmlFor="email" className={labelClass}>
        Create a client account
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoCapitalize="none"
        spellCheck={false}
        placeholder="client@example.com"
        className={`${inputBase} ${okBorder}`}
      />
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Creating…" : "Create account"}
      </button>
      {state?.error && (
        <p role="alert" className={errorClass}>
          {state.error}
        </p>
      )}
      {state?.created && (
        <div role="status" className={noticeClass}>
          <p>
            Created <strong>{state.created.email}</strong>.{" "}
            {state.created.emailed
              ? "Login details were emailed to them."
              : state.created.emailError
                ? `Couldn't email them automatically (${state.created.emailError}).`
                : "Send them their login details below."}
          </p>
          <p>
            Temporary password (shown once):{" "}
            <code className="font-mono">{state.created.password}</code>
          </p>
          {!state.created.emailed && (
            <a
              href={mailtoLink(state.created.email, state.created.password)}
              className="inline-block font-semibold underline underline-offset-2"
            >
              Email these details from your mail app
            </a>
          )}
        </div>
      )}
    </form>
  );
}
