// Prints a signed, one-hour image path for a user, for testing before the
// gallery exists. Usage: npm run image:url -- <user email> <fileId> [thumb|full]
import { config } from "dotenv";

config({ path: ".env.local" });

async function main() {
  const [email, fileId, size = "thumb"] = process.argv.slice(2);
  if (!email || !fileId || (size !== "thumb" && size !== "full")) {
    throw new Error(
      "Usage: npm run image:url -- <user email> <fileId> [thumb|full]",
    );
  }

  if (!process.env.IMAGE_URL_SECRET) {
    // Without a shared secret the dev server would reject this script's links.
    throw new Error(
      "Set IMAGE_URL_SECRET in .env.local (openssl rand -base64 32), then restart the dev server.",
    );
  }

  const { eq } = await import("drizzle-orm");
  const { db } = await import("../src/db");
  const { users } = await import("../src/db/schema");
  const { signedImagePath } = await import("../src/lib/drive/signed-url");

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1);
  if (!user) throw new Error(`No user with email ${email}.`);

  console.log("Valid for 45-60 minutes, for this user only. Open it while signed in as them:");
  console.log(signedImagePath(user.id, fileId, size));
  process.exit(0);
}

main().catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
