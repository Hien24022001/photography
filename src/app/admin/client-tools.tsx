"use client";

import { useActionState } from "react";

import {
  inputBase,
  labelClass,
  okBorder,
  submitClass,
} from "@/components/auth/ui";
import { useT } from "@/components/i18n/provider";
import { welcomeEmail } from "@/lib/welcome-email";

import { createClient, type CreateClientState } from "./actions";

const errorClass =
  "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300";
const noticeClass =
  "space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300";

// Opens the photographer's own mail app with the login details filled in.
// Fallback for when no email provider is configured.
function mailtoLink(email: string, password: string) {
  const { subject, text } = welcomeEmail(
    window.location.origin,
    email,
    password,
  );
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(text)}`;
}

export function ClientTools() {
  const [state, action, pending] = useActionState<CreateClientState, FormData>(
    createClient,
    undefined,
  );
  const t = useT();
  const text = t.admin;

  return (
    <form action={action} className="space-y-3">
      <label htmlFor="email" className={labelClass}>
        {text.createLabel}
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
        {pending ? text.creating : text.create}
      </button>
      {state?.error && (
        <p role="alert" className={errorClass}>
          {state.error}
        </p>
      )}
      {state?.created && (
        <div role="status" className={noticeClass}>
          <p>
            {text.created} <strong>{state.created.email}</strong>.{" "}
            {state.created.emailed
              ? text.emailed
              : state.created.emailError
                ? text.emailFailed(state.created.emailError)
                : text.sendYourself}
          </p>
          <p>
            {text.temporaryPassword}{" "}
            <code className="font-mono">{state.created.password}</code>
          </p>
          {!state.created.emailed && (
            <a
              href={mailtoLink(state.created.email, state.created.password)}
              className="inline-block font-semibold underline underline-offset-2"
            >
              {text.mailApp}
            </a>
          )}
        </div>
      )}
    </form>
  );
}
