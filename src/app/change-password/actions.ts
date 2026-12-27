"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { users } from "@/db/schema";
import { requireSignedIn } from "@/lib/auth/guards";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { defaultLandingPath } from "@/lib/auth/return-to";
import {
  ChangePasswordSchema,
  translateErrors,
  type ChangePasswordFormState,
} from "@/lib/auth/validation";
import { getT } from "@/lib/i18n/server";
import { checkRateLimit, tooManyAttemptsMessage } from "@/lib/rate-limit";

export async function changePassword(
  _state: ChangePasswordFormState,
  formData: FormData,
): Promise<ChangePasswordFormState> {
  // Re-checked here: Server Actions are public endpoints.
  const user = await requireSignedIn();

  const limit = await checkRateLimit("password");
  if (!limit.ok) {
    return {
      formError: tooManyAttemptsMessage(limit.retryAfterSeconds, await getT()),
    };
  }

  const parsed = ChangePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const { validation } = await getT();
    return {
      errors: translateErrors(parsed.error.flatten().fieldErrors, validation),
    };
  }

  const { currentPassword, newPassword } = parsed.data;

  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (!row || !(await verifyPassword(currentPassword, row.passwordHash))) {
    const { changePassword: text } = await getT();
    return { errors: { currentPassword: [text.wrongCurrent] } };
  }

  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(newPassword),
      mustChangePassword: false,
    })
    .where(eq(users.id, user.id));

  redirect(defaultLandingPath(user.role));
}
