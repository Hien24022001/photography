import { z } from "zod";

// Single source of truth: the server enforces these, and the register form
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

export const RegisterSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    // abort: report only this message, not the character-set one, when too short.
    .min(3, { error: "Username must be at least 3 characters.", abort: true })
    .max(32, "Username must be at most 32 characters.")
    .regex(
      /^[a-z0-9._-]+$/,
      "Use only letters, numbers, dots, dashes and underscores.",
    ),
  password: z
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
    }),
});

// Login only checks presence: complexity rules apply when a password is set,
// and must not reveal anything about what a valid password looks like.
export const LoginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Enter your username."),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(PASSWORD_MAX_LENGTH, "Enter your password."),
});

export type LoginFormState =
  | {
      errors?: { username?: string[]; password?: string[] };
      values?: { username: string };
      // Generic credential failure, shown above the button.
      message?: string;
    }
  | undefined;

export type RegisterFormState =
  | {
      errors?: { username?: string[]; password?: string[] };
      // Echoed back so the form can keep the username (never the password).
      values?: { username: string };
      message?: string;
      success?: boolean;
      // Form-level failure (e.g. rate limited), shown above the button.
      formError?: string;
    }
  | undefined;
