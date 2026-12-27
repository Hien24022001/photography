import { z } from "zod";

// Single source of truth: the server enforces these, and the change-password form
// uses the same list for its live checklist.
//
// Messages are keys into the dictionaries' `validation` (see lib/i18n).
export const PASSWORD_MAX_LENGTH = 128; // also bounds hashing cost

export const PASSWORD_RULES = [
  {
    id: "length",
    test: (p: string) => p.length >= 10,
  },
  {
    id: "lower",
    test: (p: string) => /[a-z]/.test(p),
  },
  {
    id: "upper",
    test: (p: string) => /[A-Z]/.test(p),
  },
  { id: "number", test: (p: string) => /[0-9]/.test(p) },
  {
    id: "special",
    test: (p: string) => /[^A-Za-z0-9\s]/.test(p),
  },
] as const;

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "emailTooLong")
  .pipe(z.email("emailInvalid"));

export const PasswordSchema = z
  .string()
  .max(PASSWORD_MAX_LENGTH, "passwordTooLong")
  .superRefine((value, ctx) => {
    for (const rule of PASSWORD_RULES) {
      if (!rule.test(value)) {
        ctx.addIssue({ code: "custom", message: rule.id });
      }
    }
  });

export const ChangePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "enterCurrent")
      .max(PASSWORD_MAX_LENGTH, "enterCurrent"),
    newPassword: PasswordSchema,
    confirmPassword: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.confirmPassword !== v.newPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "mismatch",
      });
    }
    if (v.currentPassword === v.newPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "samePassword",
      });
    }
  });

// Login only checks presence: complexity rules apply when a password is set,
// and must not reveal anything about what a valid password looks like.
export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "enterEmail"),
  password: z
    .string()
    .min(1, "enterPassword")
    .max(PASSWORD_MAX_LENGTH, "enterPassword"),
});

export type LoginFormState =
  | {
      errors?: { email?: string[]; password?: string[] };
      values?: { email: string };
      // Generic credential failure, shown above the button.
      message?: string;
    }
  | undefined;

export type ChangePasswordFormState =
  | {
      errors?: {
        currentPassword?: string[];
        newPassword?: string[];
        confirmPassword?: string[];
      };
      // Form-level failure (e.g. wrong current password, rate limited).
      formError?: string;
    }
  | undefined;

/** Turns the keys a failed parse reports into text. */
export function translateErrors<T extends Record<string, string[] | undefined>>(
  errors: T,
  messages: Record<string, string>,
): T {
  return Object.fromEntries(
    Object.entries(errors).map(([field, keys]) => [
      field,
      keys?.map((key) => messages[key] ?? key),
    ]),
  ) as T;
}
