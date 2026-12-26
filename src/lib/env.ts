import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
  // Optional: seconds of inactivity before a session expires (default 30 min).
  // Lower it (e.g. 20) to test expiry locally. Bounded so a typo can't disable it.
  SESSION_IDLE_SECONDS: z.coerce
    .number()
    .int()
    .min(5)
    .max(60 * 60 * 24 * 7)
    .default(60 * 30),
  // Google Cloud service account key (the full JSON, as a single-line string).
  // Optional at boot so the app runs without Drive; the Drive client throws a
  // clear error on first use if it is missing or malformed.
  GOOGLE_SERVICE_ACCOUNT_JSON: z.string().min(1).optional(),
  // Signs image URLs (HMAC). Required in production (all instances must share
  // it); in development a random per-run secret is used when it is unset.
  // Generate one with: openssl rand -base64 32
  IMAGE_URL_SECRET: z.string().min(32).optional(),
  // Transactional email (Resend). Both optional: without them the admin page
  // falls back to a "compose in your mail app" link.
  RESEND_API_KEY: z.string().min(1).optional(),
  // Verified sender, e.g. "Studio Name <hello@yourdomain.com>".
  EMAIL_FROM: z.string().min(1).optional(),
});

// A blank line like `RESEND_API_KEY=` (copied from .env.example) means "unset",
// not an empty value that fails validation.
const raw = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== ""),
);

const parsed = schema.safeParse(raw);

if (!parsed.success) {
  // Report variable names and problems only, never the values.
  const problems = parsed.error.issues
    .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
    .join("\n");
  throw new Error(
    `Invalid or missing environment variables:\n${problems}\nSee .env.example.`,
  );
}

export const env = parsed.data;
