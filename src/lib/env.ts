import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
});

const parsed = schema.safeParse(process.env);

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
