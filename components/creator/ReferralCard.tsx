"use client";
// Referral loop: блогер приглашает других блогеров. Ссылка с UTM, чтобы видеть канал в аналитике.
import { useState } from "react";
import { useCopy } from "@/components/LangProvider";
import { track } from "@/lib/analytics";

export function ReferralCard({ handle }: { handle: string }) {
  const t = useCopy().referral;
  const [copied, setCopied] = useState(false);
  const origin = typeof window === "undefined" ? "https://admatch.me" : window.location.origin;
  const link = `${origin}/creator/join?utm_source=referral&utm_medium=creator&utm_campaign=${encodeURIComponent(handle)}`;
  const text = `${t.message} ${link}`;

  async function copyLink() {
    track("referral_share", { channel: "copy" });
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      /* пользователь скопирует вручную из поля */
    }
  }

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-xl font-extrabold">{t.title}</h2>
      <p className="mt-1 text-ink-muted">{t.text}</p>
      <p className="mt-3 select-all break-all rounded-xl bg-page px-4 py-2.5 text-sm">{link}</p>
      <div className="mt-3 flex flex-col gap-2 xs:flex-row xs:flex-wrap">
        <button type="button" onClick={copyLink} className="btn-secondary btn-sm">
          {copied ? t.copied : t.copy}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("referral_share", { channel: "whatsapp" })}
          className="btn btn-sm bg-[#1E7A4D] text-white hover:bg-[#17633E]"
        >
          {t.whatsapp}
        </a>
        <a
          href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t.message)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("referral_share", { channel: "telegram" })}
          className="btn btn-sm bg-[#1F6FA8] text-white hover:bg-[#195C8C]"
        >
          {t.telegram}
        </a>
      </div>
    </section>
  );
}
