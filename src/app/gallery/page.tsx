import Link from "next/link";
import { Suspense } from "react";

import { AuthShell, footerLinkClass, submitClass } from "@/components/auth/ui";
import { requireUser } from "@/lib/auth/guards";

import { logout } from "../login/actions";

export const metadata = { title: "Your gallery" };

// Reading the session is request-time work, so it sits behind Suspense and the
// shell around it can still be prerendered (Cache Components).
async function GalleryContent() {
  const user = await requireUser();
  return (
    <AuthShell
      title="Your gallery"
      subtitle={`Signed in as ${user.username}. Your photos will appear here soon.`}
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

export default function GalleryPage() {
  return (
    <Suspense fallback={null}>
      <GalleryContent />
    </Suspense>
  );
}
