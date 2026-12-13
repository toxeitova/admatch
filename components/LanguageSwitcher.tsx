"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, LOCALES, type Locale } from "@/lib/i18n";
import { useCopy, useLocale } from "./LocaleProvider";

/** Переключатель «Рус | Қаз»: пишет выбор в cookie на год и перерисовывает страницу на сервере. */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const router = useRouter();
  const current = useLocale();
  const copy = useCopy();
  const [pending, startTransition] = useTransition();

  function choose(locale: Locale) {
    if (locale === current) return;
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    document.documentElement.lang = locale;
    startTransition(() => router.refresh());
  }

  const other = LOCALES.find((l) => l !== current)!;

  return (
    <>
      {/* Телефон: одна кнопка с другим языком, чтобы шапка помещалась */}
      <button
        type="button"
        lang={other}
        onClick={() => choose(other)}
        aria-label={`${copy.lang.label}: ${copy.lang.full[other]}`}
        title={copy.lang.full[other]}
        className={`inline-flex h-10 items-center rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink-muted hover:text-ink sm:hidden ${pending ? "opacity-60" : ""}`}
      >
        {copy.lang.short[other]}
      </button>
      <div
      role="group"
      aria-label={copy.lang.label}
      className={`hidden h-10 items-center rounded-full border border-line bg-white p-1 text-sm font-semibold sm:inline-flex ${pending ? "opacity-60" : ""} ${className}`}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === current}
          aria-label={copy.lang.full[l]}
          title={copy.lang.full[l]}
          onClick={() => choose(l)}
          className={`h-8 rounded-full px-2.5 transition-colors ${
            l === current ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
          }`}
        >
          {copy.lang.short[l]}
        </button>
      ))}
      </div>
    </>
  );
}
