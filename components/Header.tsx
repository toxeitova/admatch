"use client";
import Link from "next/link";
import { useCopy } from "./LangProvider";
import { supportWhatsAppUrl } from "@/lib/env";
import { track } from "@/lib/analytics";
import { LangSwitch } from "./LangSwitch";
import { ThemeSwitch } from "./ThemeSwitch";
import { Logo } from "./Logo";

export function Header({ showCta = true }: { showCta?: boolean }) {
  const copy = useCopy();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-page/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-5" aria-label={copy.nav.aria}>
          <Link href="/#how" className="hidden text-sm font-semibold text-ink-muted hover:text-ink md:inline">
            {copy.nav.how}
          </Link>
          <Link href="/bloggers" className="hidden text-sm font-semibold text-ink-muted hover:text-ink sm:inline">
            {copy.nav.catalog}
          </Link>
          <Link href="/creator/join" onClick={() => track("creator_cta_click", { place: "header" })} className="hidden text-sm font-semibold text-ink-muted hover:text-ink lg:inline">
            {copy.nav.creators}
          </Link>
          <LangSwitch />
          <ThemeSwitch />
          <a
            href={supportWhatsAppUrl(copy.support.whatsapp, copy.support.message)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={copy.footer.support}
            className="hidden h-10 items-center rounded-full border border-line bg-surface px-3 text-sm font-semibold text-ink-muted hover:text-ink xs:inline-flex"
          >
            <span aria-hidden="true">💬</span>
            <span className="ml-1.5 hidden sm:inline">{copy.support.nav}</span>
          </a>
          {showCta && (
            <Link href="/request" onClick={() => track("business_cta_click", { place: "header" })} className="btn-primary btn-sm whitespace-nowrap">
              <span className="sm:hidden">{copy.nav.ctaShort}</span>
              <span className="hidden sm:inline">{copy.nav.cta}</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
