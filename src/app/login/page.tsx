import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthShell, footerLinkClass } from "@/components/auth/ui";
import { defaultLandingPath } from "@/lib/auth/return-to";
import { getSession } from "@/lib/auth/session";

import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

// Reading the session is request-time work, so it lives in its own Suspense
// boundary and the rest of the page stays part of the static shell.
async function RedirectIfSignedIn() {
  const session = await getSession();
  if (session) redirect(defaultLandingPath(session.role));
  return null;
}

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to view your gallery."
      footer={
        <>
          New here?{" "}
          <Link href="/register" className={footerLinkClass}>
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <LoginForm />
    </AuthShell>
  );
}
