import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { sql } = await import("drizzle-orm");
  const { db } = await import("../src/db");
  const result = await db.execute(sql`select version() as version`);
  console.log("Connected:", result[0].version);
  process.exit(0);
}

main().catch((err) => {
  console.error("DB connection failed:", err.message);
  process.exit(1);
});
