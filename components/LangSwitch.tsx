"use client";
import { useState } from "react";
import { flushNow, track } from "@/lib/analytics";
import { LANGS, LANG_COOKIE, LANG_LABELS, type Lang } from "@/lib/i18n";
import { useCopy, useLang } from "./LangProvider";

/** Переключатель RU / ҚАЗ: пишет cookie на год и перезагружает страницу (заново рендерится сервером на новом языке). */
export function LangSwitch() {
  const lang = useLang();
  const copy = useCopy();
  const [pending, setPending] = useState(false);

  function choose(next: Lang) {
    if (next === lang || pending) return;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    track("lang_switched", { from: lang, to: next });
    flushNow();
    setPending(true);
    // даём событию уйти и перезагружаем: так GA4/Метрика тоже получают новый язык
    setTimeout(() => window.location.reload(), 150);
  }

  return (
    <div
      role="group"
      aria-label={copy.nav.lang}
      className={`inline-flex h-10 shrink-0 items-center rounded-full border border-line bg-surface p-1 text-xs font-bold ${pending ? "opacity-60" : ""}`}
    >
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={l === lang}
          lang={l}
          className={`h-8 rounded-full px-2 sm:px-2.5 transition-colors ${l === lang ? "bg-inverse text-inverse-ink" : "text-ink-muted hover:text-ink"}`}
        >
          {LANG_LABELS[l]}
        </button>
      ))}
    </div>
  );
}
