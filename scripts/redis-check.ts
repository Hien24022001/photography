import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { redis } = await import("../src/lib/redis");
  const key = "healthcheck:ping";
  await redis.set(key, "pong", { ex: 30 });
  const value = await redis.get<string>(key);
  await redis.del(key);
  if (value !== "pong") throw new Error(`unexpected value: ${value}`);
  console.log("Redis OK: set/get/del round trip succeeded");
  process.exit(0);
}

main().catch((err) => {
  console.error("Redis check failed:", err.message);
  process.exit(1);
});
