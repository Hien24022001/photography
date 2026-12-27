"use server";

import { cookies } from "next/headers";

import { LOCALE_COOKIE, LOCALE_TTL_SECONDS, toLocale } from "@/lib/i18n";

/** Remembers the chosen language. Setting the cookie re-renders the page. */
export async function setLocale(locale: string): Promise<void> {
  (await cookies()).set(LOCALE_COOKIE, toLocale(locale), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LOCALE_TTL_SECONDS,
  });
}
