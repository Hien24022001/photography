import Link from "next/link";
import { Suspense } from "react";

import { AuthShell, footerLinkClass, submitClass } from "@/components/auth/ui";
import { requireAdmin } from "@/lib/auth/guards";

import { logout } from "../login/actions";

export const metadata = { title: "Admin" };

async function AdminContent() {
  const user = await requireAdmin();
  return (
    <AuthShell
      title="Admin"
      subtitle={`Signed in as ${user.username}. Client management will appear here.`}
      footer={
        <Link href="/" className={footerLinkClass}>
          Back to home
        </Link>
      }
    >
      <form action={logout}>
        <button type="submit" className={submitClass}>
          Sign out
        </button>
      </form>
    </AuthShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminContent />
    </Suspense>
  );
}
