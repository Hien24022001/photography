import { Suspense } from "react";

import { AuthShell } from "@/components/auth/ui";
import { requireSignedIn } from "@/lib/auth/guards";

import { logout } from "../login/actions";
import { ChangePasswordForm } from "./change-password-form";

export const metadata = { title: "Choose a new password" };

async function Content() {
  const user = await requireSignedIn();
  return (
    <AuthShell
      title="Choose a new password"
      subtitle={
        user.mustChangePassword
          ? "Your account was set up with a temporary password. Replace it to continue."
          : "Enter your current password, then choose a new one."
      }
      footer={
        <form action={logout}>
          <button type="submit" className="cursor-pointer underline">
            Sign out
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
