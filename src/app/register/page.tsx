import Link from "next/link";

import { AuthShell, footerLinkClass } from "@/components/auth/ui";

import { RegisterForm } from "./register-form";

export const metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Register to view and select your photos."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className={footerLinkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
