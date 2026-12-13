"use client";

import Link from "next/link";
import { useCopy } from "./LocaleProvider";

export function Logo() {
  const copy = useCopy();
  return (
    <Link href="/" className="inline-flex items-baseline text-xl font-extrabold tracking-tight text-ink" aria-label={copy.brand}>
      AdMatch
      <span aria-hidden className="ml-0.5 inline-block h-2 w-2 rounded-full bg-accent" />
    </Link>
  );
}
