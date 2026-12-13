// Языки сайта: русский (по умолчанию) и казахский. Выбор хранится в cookie am_lang.
import { copy as ru, type Copy } from "./copy.ru";
import { copy as kk } from "./copy.kk";

export const LANGS = ["ru", "kk"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "ru";
export const LANG_COOKIE = "am_lang";
export const LANG_LABELS: Record<Lang, string> = { ru: "RU", kk: "ҚАЗ" };

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

const DICTS: Record<Lang, Copy> = { ru, kk };

export function getCopy(lang: Lang = DEFAULT_LANG): Copy {
  return DICTS[lang] ?? DICTS[DEFAULT_LANG];
}

/** Название ниши на языке интерфейса (в БД хранится русское). */
export function nicheLabel(n: string, c: Copy): string {
  return c.niches[n] ?? n;
}

/** Язык из заголовка Cookie (для API-роутов). */
export function langFromCookieHeader(header: string | null): Lang {
  const m = header?.match(/(?:^|;\s*)am_lang=([a-z]+)/);
  return m && isLang(m[1]) ? m[1] : DEFAULT_LANG;
}
