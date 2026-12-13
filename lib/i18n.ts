// Языки интерфейса. Выбор хранится в cookie (без префикса в URL), по умолчанию русский.
export const LOCALES = ["ru", "kk"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ru";
/** Cookie с выбранным языком; живёт год, чтобы выбор сохранялся между визитами. */
export const LOCALE_COOKIE = "am_lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export function toLocale(v: unknown): Locale {
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

/** Локаль для Intl (даты, числа). */
export const INTL_LOCALE: Record<Locale, string> = { ru: "ru-RU", kk: "kk-KZ" };
/** og:locale */
export const OG_LOCALE: Record<Locale, string> = { ru: "ru_RU", kk: "kk_KZ" };
