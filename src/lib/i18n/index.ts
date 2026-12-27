import { en, type Dictionary } from "./en";
import { vi } from "./vi";

export type { Dictionary };

export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "vi";
export const LOCALE_COOKIE = "lang";
export const LOCALE_TTL_SECONDS = 60 * 60 * 24 * 365;

const dictionaries: Record<Locale, Dictionary> = { vi, en };

/** Anything unknown, such as a hand-edited cookie, means the default. */
export function toLocale(value: unknown): Locale {
  return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
