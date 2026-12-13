"use client";

import Link from "next/link";
import { supportWhatsAppUrl } from "@/lib/env";
import { useCopy } from "./LocaleProvider";

export function Footer() {
  const copy = useCopy();
  return (
    <footer className="mt-auto border-t border-line/70">
      <div className="container-page flex flex-col gap-2 py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <span>{copy.footer.copyright}</span>
        <a
          href={supportWhatsAppUrl(copy.support.whatsapp, copy.support.message)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 font-semibold text-[#1E6B47] underline-offset-4 hover:underline"
        >
          💬 {copy.footer.support}
        </a>
        {/* На узких телефонах ссылки «Блогерам» нет в шапке — она здесь */}
        <Link href="/creator/join" className="font-semibold underline-offset-4 hover:text-ink hover:underline xs:hidden">
          {copy.nav.bloggers}
        </Link>
        <Link href="/terms" className="font-semibold underline-offset-4 hover:text-ink hover:underline">
          {copy.footer.terms}
        </Link>
      </div>
    </footer>
  );
}
