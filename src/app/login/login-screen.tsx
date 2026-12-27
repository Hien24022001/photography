"use client";

import { AuthShell } from "@/components/auth/ui";
import { useT } from "@/components/i18n/provider";

import { LoginForm } from "./login-form";

export function LoginScreen({ children }: { children: React.ReactNode }) {
  const { login: t } = useT();
  return (
    <AuthShell title={t.title} subtitle={t.subtitle} footer={t.footer}>
      {children}
      <LoginForm />
    </AuthShell>
  );
}
