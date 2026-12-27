import { Suspense } from "react";

import { AuthShell } from "@/components/auth/ui";
import { requireSignedIn } from "@/lib/auth/guards";
import { getT } from "@/lib/i18n/server";

import { logout } from "../login/actions";
import { ChangePasswordForm } from "./change-password-form";

export async function generateMetadata() {
  return { title: (await getT()).titles.changePassword };
}

async function Content() {
  const user = await requireSignedIn();
  const t = await getT();
  return (
    <AuthShell
      title={t.changePassword.title}
      subtitle={
        user.mustChangePassword
          ? t.changePassword.temporary
          : t.changePassword.voluntary
      }
      footer={
        <form action={logout}>
          <button type="submit" className="cursor-pointer underline">
            {t.signOut}
          </button>
        </form>
      }
    >
      <ChangePasswordForm />
    </AuthShell>
  );
}

export default function ChangePasswordPage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  );
}
