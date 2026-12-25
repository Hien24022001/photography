import { config } from "dotenv";
config({ path: ".env.local" });

// Usage: npm run admin:create -- you@example.com
// Creates the photographer (admin) account with a generated password, printed
// once. The password must be changed at first login.
async function main() {
  const { eq } = await import("drizzle-orm");
  const { db } = await import("../src/db");
  const { users } = await import("../src/db/schema");
  const { generatePassword } = await import("../src/lib/auth/generate-password");
  const { hashPassword } = await import("../src/lib/auth/password");
  const { EmailSchema } = await import("../src/lib/auth/validation");

  const parsed = EmailSchema.safeParse(process.argv[2]);
  if (!parsed.success) {
    throw new Error("Usage: npm run admin:create -- you@example.com");
  }
  const email = parsed.data;

  const [existing] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) {
    throw new Error(
      `${email} already exists (role: ${existing.role}). Nothing changed.`,
    );
  }

  const password = generatePassword();
  await db.insert(users).values({
    email,
    passwordHash: await hashPassword(password),
    role: "admin",
    mustChangePassword: true,
  });

  console.log(`Admin created: ${email}`);
  console.log(`Temporary password (shown once): ${password}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
