import Link from "next/link";
import { Suspense } from "react";

import { AuthShell, footerLinkClass, submitClass } from "@/components/auth/ui";
import { requireAdmin } from "@/lib/auth/guards";

import { logout } from "../login/actions";
import { ClientTools } from "./client-tools";

export const metadata = { title: "Admin" };

async function AdminContent() {
  const user = await requireAdmin();
  return (
    <AuthShell
      title="Admin"
      subtitle={`Signed in as ${user.email}. Onboard a client below.`}
      footer={
        <Link href="/" className={footerLinkClass}>
          Back to home
        </Link>
      }
    >
      <ClientTools />
      <form action={logout} className="mt-8">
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
