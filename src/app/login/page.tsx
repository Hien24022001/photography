import { redirect } from "next/navigation";
import { Suspense } from "react";

import { defaultLandingPath } from "@/lib/auth/return-to";
import { getSession } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";

import { LoginScreen } from "./login-screen";

export async function generateMetadata() {
  return { title: (await getT()).titles.signIn };
}

// Reading the session is request-time work, so it lives in its own Suspense
// boundary and the rest of the page stays part of the static shell.
async function RedirectIfSignedIn() {
  const session = await getSession();
  if (session) redirect(defaultLandingPath(session.role));
  return null;
}

export default function LoginPage() {
  return (
    <LoginScreen>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
    </LoginScreen>
  );
}
