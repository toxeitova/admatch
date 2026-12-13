// Словарь по языку. На сервере — getServerCopy() (lib/locale.server.ts), в клиентских компонентах — useCopy().
import { copy as kk } from "./copy.kk";
import { copy as ru, type Copy } from "./copy.ru";
import type { Locale } from "./i18n";

export type { Copy };

const DICTS: Record<Locale, Copy> = { ru, kk };

export function getCopy(locale: Locale): Copy {
  return DICTS[locale] ?? ru;
}
