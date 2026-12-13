"use client";
import { createContext, useContext } from "react";
import { DEFAULT_LANG, getCopy, type Lang } from "@/lib/i18n";
import type { Copy } from "@/lib/copy.ru";

const LangContext = createContext<Lang>(DEFAULT_LANG);

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

/** Словарь интерфейса на выбранном языке. */
export function useCopy(): Copy {
  return getCopy(useContext(LangContext));
}
