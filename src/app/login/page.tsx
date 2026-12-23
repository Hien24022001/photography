import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell, footerLinkClass } from "@/components/auth/ui";
import { getSession } from "@/lib/auth/session";

import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  // Already signed in: nothing to do here.
  if (await getSession()) redirect("/");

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
      <LoginForm />
    </AuthShell>
  );
}
