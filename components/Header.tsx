"use client";

import Link from "next/link";
import { supportWhatsAppUrl } from "@/lib/env";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useCopy } from "./LocaleProvider";
import { Logo } from "./Logo";

export function Header({ showCta = true }: { showCta?: boolean }) {
  const copy = useCopy();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-page/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-3">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-5" aria-label={copy.nav.aria}>
          <Link href="/#how" className="hidden text-sm font-semibold text-ink-muted hover:text-ink md:inline">
            {copy.nav.how}
          </Link>
          <Link href="/creator/join" className="hidden text-sm font-semibold text-ink-muted hover:text-ink xs:inline">
            {copy.nav.bloggers}
          </Link>
          <LanguageSwitcher />
          <a
            href={supportWhatsAppUrl(copy.support.whatsapp, copy.support.message)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={copy.footer.support}
            className="inline-flex h-10 items-center rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink-muted hover:text-ink"
          >
            <span aria-hidden="true">💬</span>
            <span className="ml-1.5 hidden sm:inline">{copy.support.nav}</span>
          </a>
          {showCta && (
            <Link href="/request" className="btn-primary btn-sm whitespace-nowrap">
              <span className="sm:hidden">{copy.nav.ctaShort}</span>
              <span className="hidden sm:inline">{copy.nav.cta}</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
