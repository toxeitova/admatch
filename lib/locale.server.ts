import "server-only";
import { cookies } from "next/headers";
import { getCopy } from "./copy";
import { LOCALE_COOKIE, toLocale, type Locale } from "./i18n";

/** Язык из cookie am_lang (страницы, layout и API-роуты). */
export async function getLocale(): Promise<Locale> {
  return toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

export async function getServerCopy() {
  return getCopy(await getLocale());
}
