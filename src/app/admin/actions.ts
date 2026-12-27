"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { db } from "@/db";
import { folderMappings, users } from "@/db/schema";
import { generatePassword } from "@/lib/auth/generate-password";
import { requireAdmin } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import { EmailSchema } from "@/lib/auth/validation";
import { FolderUnavailableError, getFolderInfo, parseFolderInput } from "@/lib/drive/folder";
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

export type MapFolderState = { error?: string; mapped?: string } | undefined;

/** Photographer grants a client access to one Drive folder. */
export async function mapFolder(
  _state: MapFolderState,
  formData: FormData,
): Promise<MapFolderState> {
  await requireAdmin();

  const userId = z.string().uuid().safeParse(formData.get("userId"));
  if (!userId.success) return { error: "Unknown client." };

  const raw = formData.get("folder");
  const folderId = typeof raw === "string" ? parseFolderInput(raw) : null;
  if (!folderId) {
    return { error: "Paste a Google Drive folder link or its id." };
  }

  // Only clients get mappings: admins already see everything.
  const [client] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId.data), eq(users.role, "client")))
    .limit(1);
  if (!client) return { error: "Unknown client." };

  let folder;
  try {
    folder = await getFolderInfo(folderId);
  } catch (e) {
    if (e instanceof FolderUnavailableError) return { error: e.message };
    console.error("Drive folder lookup failed:", e);
    return { error: "Couldn't check that folder. Try again." };
  }

  const inserted = await db
    .insert(folderMappings)
    .values({
      userId: client.id,
      driveFolderId: folder.id,
      folderName: folder.name,
    })
    .onConflictDoNothing()
    .returning({ id: folderMappings.id });
  if (inserted.length === 0) {
    return { error: "That folder is already mapped to this client." };
  }

  revalidatePath("/admin");
  return { mapped: folder.name };
}

const MappingId = z.string().uuid();

/** Photographer lets a client change their completed picks again. */
export async function reopenPicks(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = MappingId.safeParse(formData.get("mappingId"));
  if (!id.success) return;

  await db
    .update(folderMappings)
    .set({ picksCompletedAt: null })
    .where(eq(folderMappings.id, id.data));
  revalidatePath("/admin");
}

/** Photographer revokes one folder from a client. Takes effect on their next request. */
export async function unmapFolder(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = MappingId.safeParse(formData.get("mappingId"));
  if (!id.success) return;

  await db.delete(folderMappings).where(eq(folderMappings.id, id.data));
  revalidatePath("/admin");
}
