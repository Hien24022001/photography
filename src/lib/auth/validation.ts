import { z } from "zod";

// Single source of truth: the server enforces these, and the change-password form
// uses the same list for its live checklist.
export const PASSWORD_MAX_LENGTH = 128; // also bounds hashing cost

export const PASSWORD_RULES = [
  {
    id: "length",
    label: "At least 10 characters",
    test: (p: string) => p.length >= 10,
  },
  {
    id: "lower",
    label: "One lowercase letter",
    test: (p: string) => /[a-z]/.test(p),
  },
  {
    id: "upper",
    label: "One uppercase letter",
    test: (p: string) => /[A-Z]/.test(p),
  },
  { id: "number", label: "One number", test: (p: string) => /[0-9]/.test(p) },
  {
    id: "special",
    label: "One special character (e.g. ! @ # $ %)",
    test: (p: string) => /[^A-Za-z0-9\s]/.test(p),
  },
] as const;

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email must be at most 254 characters.")
  .pipe(z.email("Enter a valid email address."));

export const PasswordSchema = z
  .string()
  .max(
    PASSWORD_MAX_LENGTH,
    `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`,
  )
  .superRefine((value, ctx) => {
    for (const rule of PASSWORD_RULES) {
      if (!rule.test(value)) {
        ctx.addIssue({ code: "custom", message: rule.label });
      }
    }
  });

export const ChangePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Enter your current password.")
      .max(PASSWORD_MAX_LENGTH, "Enter your current password."),
    newPassword: PasswordSchema,
    confirmPassword: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.confirmPassword !== v.newPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords don't match.",
      });
    }
    if (v.currentPassword === v.newPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Choose a password different from your current one.",
      });
    }
  });

// Login only checks presence: complexity rules apply when a password is set,
// and must not reveal anything about what a valid password looks like.
export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Enter your email."),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(PASSWORD_MAX_LENGTH, "Enter your password."),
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
