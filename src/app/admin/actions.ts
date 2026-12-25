"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { db } from "@/db";
import { users } from "@/db/schema";
import { generatePassword } from "@/lib/auth/generate-password";
import { requireAdmin } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import { EmailSchema } from "@/lib/auth/validation";
import { sendEmail, welcomeEmail } from "@/lib/email";

export type CreateClientState =
  | {
      error?: string;
      // Shown once: only the hash is stored, so it can't be shown again.
      created?: {
        email: string;
        password: string;
        // Whether the login details were emailed automatically.
        emailed: boolean;
        // Why not, when email is configured but sending failed.
        emailError?: string;
      };
    }
  | undefined;

/**
 * Photographer creates a client account with a generated password. The client
 * is forced to replace it at their first login. The details are emailed when
 * an email provider is configured; otherwise the admin page offers a mailto link.
 */
export async function createClient(
  _state: CreateClientState,
  formData: FormData,
): Promise<CreateClientState> {
  await requireAdmin();

  const parsed = EmailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const password = generatePassword();
  const inserted = await db
    .insert(users)
    .values({
      email: parsed.data,
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
    })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });

  if (inserted.length === 0) {
    return { error: "An account with that email already exists." };
  }

  revalidatePath("/admin");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const sent = await sendEmail(
    welcomeEmail(`${proto}://${host}`, parsed.data, password),
  );

  return {
    created: {
      email: parsed.data,
      password,
      emailed: sent.ok,
      emailError: sent.ok ? undefined : sent.reason,
    },
  };
}
