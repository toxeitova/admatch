import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LANG, LANG_COOKIE, getCopy, isLang, type Lang } from "./i18n";

/** Язык текущего запроса (cookie am_lang). */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : DEFAULT_LANG;
}

export async function getServerCopy() {
  const lang = await getLang();
  return { lang, copy: getCopy(lang) };
}
