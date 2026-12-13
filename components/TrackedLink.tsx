"use client";
// Ссылка, которая пишет событие клика (для CTA на серверных страницах).
import Link from "next/link";
import { track } from "@/lib/analytics";
import type { EventName } from "@/lib/niches";

export function TrackedLink({
  href,
  event,
  place,
  className,
  children,
}: {
  href: string;
  event: Extract<EventName, "business_cta_click" | "creator_cta_click">;
  place: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={className} onClick={() => track(event, { place })}>
      {children}
    </Link>
  );
}
