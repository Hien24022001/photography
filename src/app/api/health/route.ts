import { connection } from "next/server";

type Status = "ok" | "error";

// Reports whether Postgres and Redis are reachable. Returns statuses only,
// never connection details or error messages.
export async function GET() {
  // Run at request time, not during prerender/build.
  await connection();

  // Imported lazily so a missing env var reports "error" instead of
  // failing the build.
  const [database, redis] = await Promise.all([checkDatabase(), checkRedis()]);
  const ok = database === "ok" && redis === "ok";

  return Response.json(
    { status: ok ? "ok" : "error", database, redis },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

async function checkDatabase(): Promise<Status> {
  try {
    const { sql } = await import("drizzle-orm");
    const { db } = await import("@/db");
    await db.execute(sql`select 1`);
    return "ok";
  } catch {
    return "error";
  }
}

async function checkRedis(): Promise<Status> {
  try {
    const { redis } = await import("@/lib/redis");
    await redis.ping();
    return "ok";
  } catch {
    return "error";
  }
}
