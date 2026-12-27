"use client";

import { createContext, useContext } from "react";

import { DEFAULT_LOCALE, getDictionary, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext);

/** The text in the visitor's language. */
export const useT = () => getDictionary(useLocale());
