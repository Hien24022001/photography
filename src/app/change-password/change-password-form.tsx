"use client";

import { useActionState, useState } from "react";

import {
  EyeIcon,
  FieldErrors,
  LockIcon,
  Spinner,
  errBorder,
  inputBase,
  labelClass,
  leadingIcon,
  okBorder,
  submitClass,
} from "@/components/auth/ui";
import { useT } from "@/components/i18n/provider";
import { PASSWORD_MAX_LENGTH, PASSWORD_RULES } from "@/lib/auth/validation";

import { changePassword } from "./actions";

type FieldName = "currentPassword" | "newPassword" | "confirmPassword";

const fields: { name: FieldName; autoComplete: string }[] = [
  { name: "currentPassword", autoComplete: "current-password" },
  { name: "newPassword", autoComplete: "new-password" },
  { name: "confirmPassword", autoComplete: "new-password" },
];

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const [newPassword, setNewPassword] = useState("");
  const t = useT();
  const text = t.changePassword;
  // One toggle per field, so revealing one doesn't reveal the others.
  const [visible, setVisible] = useState<Partial<Record<FieldName, boolean>>>(
    {},
  );

  return (
    <form
      action={action}
      onReset={() => setNewPassword("")}
      noValidate
      className="space-y-6"
    >
      {fields.map((f) => {
        const errors = state?.errors?.[f.name];
        const label = text[f.name];
        const isNew = f.name === "newPassword";
        return (
          <div key={f.name}>
            <label htmlFor={f.name} className={labelClass}>
              {label}
            </label>
            <div className="relative">
              <input
                id={f.name}
                name={f.name}
                type={visible[f.name] ? "text" : "password"}
                autoComplete={f.autoComplete}
                required
                maxLength={PASSWORD_MAX_LENGTH}
                {...(isNew
                  ? {
                      value: newPassword,
                      onChange: (e) => setNewPassword(e.target.value),
                    }
                  : {})}
                aria-invalid={!!errors}
                aria-describedby={errors ? `${f.name}-errors` : undefined}
                className={`peer ${inputBase} pr-12 ${errors ? errBorder : okBorder}`}
              />
              <span className={leadingIcon}>
                <LockIcon />
              </span>
              <button
                type="button"
                onClick={() =>
                  setVisible((v) => ({ ...v, [f.name]: !v[f.name] }))
                }
                aria-label={
                  visible[f.name] ? text.hide(label) : text.show(label)
                }
                aria-pressed={!!visible[f.name]}
                className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-r-xl text-slate-400 transition-colors hover:text-indigo-600 dark:text-slate-500 dark:hover:text-indigo-400"
              >
                <EyeIcon off={!!visible[f.name]} />
              </button>
            </div>
            <FieldErrors id={`${f.name}-errors`} errors={errors} />
            {isNew && (
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {PASSWORD_RULES.map((rule) => {
                  const met = rule.test(newPassword);
                  return (
                    <li
                      key={rule.id}
                      className={`text-xs ${
                        met
                          ? "font-medium text-emerald-600 dark:text-emerald-400"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {met ? "✓ " : "• "}
                      {t.validation[rule.id]}
                      <span className="sr-only">
                        {` (${met ? text.met : text.notMet})`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}

      {state?.formError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {state.formError}
        </p>
      )}

      <button type="submit" disabled={pending} className={submitClass}>
        {pending && <Spinner />}
        {pending ? text.saving : text.submit}
      </button>
    </form>
  );
}
