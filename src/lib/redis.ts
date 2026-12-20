import { Redis } from "@upstash/redis";

import { env } from "@/lib/env";

// HTTP-based client: no persistent connection, safe for serverless/edge.
export const redis = new Redis({
  url: env.UPSTASH_REDIS_REST_URL,
  token: env.UPSTASH_REDIS_REST_TOKEN,
});
