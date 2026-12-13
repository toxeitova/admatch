"use client";

import { useId, useState } from "react";
import { useCopy } from "./LangProvider";
import { formatCount, formatDate, formatPct, formatPrice } from "@/lib/format";
import type { Format } from "@/lib/niches";
import type { PublicMatch } from "@/lib/types";
import { PRICE_KEYS } from "@/lib/creatorValidation";
import { nicheLabel } from "@/lib/i18n";
import { safeHttpUrl } from "@/lib/url";
import { IconBadgeCheck, IconChevron, IconExternal, IconHeart, IconPin, IconSparkle } from "./Icons";

const PRICE_FIELDS: Array<[Format, "price_reels" | "price_stories" | "price_post" | "price_tiktok"]> = [
  ["reels", "price_reels"],
  ["stories", "price_stories"],
  ["post", "price_post"],
  ["tiktok", "price_tiktok"],
];
const AVATAR_COLORS = [
  "from-[#FF8A7A] to-[#FF5A4E]",
  "from-[#9C8BFF] to-[#6A4FE0]",
  "from-[#5FD3A0] to-[#2E9D6A]",
  "from-[#FFC56B] to-[#F09A1A]",
  "from-[#6BB8FF] to-[#2F7FD0]",
];

function colorFor(handle: string) {
  let h = 0;
  for (const ch of handle) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function Avatar({ handle, url, size = 56 }: { handle: string; url: string | null; size?: number }) {
  const copy = useCopy();
  const c = copy.card;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- внешние аватары из Supabase Storage/соцсетей
      <img
        src={url}
        alt={c.avatarAlt(handle)}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className="shrink-0 rounded-full object-cover ring-2 ring-white"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xl font-extrabold uppercase text-white shadow-soft ${colorFor(handle)}`}
      style={{ width: size, height: size }}
    >
      {handle.replace(/^test_/, "").charAt(0)}
    </span>
  );
}

const orDash = <T,>(v: T | null | undefined, fmt: (v: T) => string) => (v == null ? "—" : fmt(v));

/** Минимальная цена блогера: по 6 форматам из кабинета или по старым полям. */
export function minPrice(cr: PublicMatch["creator"]): number | null {
  const vals = [
    ...PRICE_KEYS.map((k) => cr[k]),
    ...PRICE_FIELDS.map(([, f]) => cr[f]),
  ].filter((v): v is number => typeof v === "number" && v > 0);
  return vals.length ? Math.min(...vals) : null;
}

export function CreatorCard({
  match,
  saved,
  onToggleSave,
  onOpen,
  onContact,
}: {
  match: PublicMatch;
  saved: boolean;
  onToggleSave: () => void;
  onOpen: () => void;
  onContact: () => void;
}) {
  const copy = useCopy();
  const c = copy.card;
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const { creator: cr, score, whyFits, parts } = match;
  const detailed = PRICE_KEYS.filter((k) => cr[k] != null && cr[k]! > 0);
  const prices = detailed.length ? [] : PRICE_FIELDS.filter(([, field]) => cr[field] != null);
  const availability = match.availability ?? [];
  const from = minPrice(cr);

  const toggle = () => {
    if (!expanded) onOpen();
    setExpanded((v) => !v);
  };

  const ageText =
    cr.audience_age_from != null && cr.audience_age_to != null
      ? c.audienceAge(cr.audience_age_from, cr.audience_age_to)
      : null;
  const genderText = cr.audience_gender ? c.audienceGender[cr.audience_gender] : null;
  const audience = c.audienceValue(ageText, genderText);

  return (
    <article
      className={`card overflow-hidden transition-shadow hover:shadow-lift ${saved ? "ring-2 ring-accent/40" : ""}`}
      aria-labelledby={`${detailsId}-title`}
    >
      {/* Совпадение: тонкая полоса сверху */}
      <div className="h-1.5 w-full bg-line" aria-hidden>
        <div className="h-full rounded-r-full" style={{ width: `${score}%`, backgroundColor: fitColors(score).color }} />
      </div>

      <div className="p-4 sm:p-5">
        {/* Шапка: аватар, ник, сердечко */}
        <div className="flex items-start gap-3">
          <Avatar handle={cr.handle} url={cr.avatar_url} size={52} />
          <div className="min-w-0 flex-1">
            <h2 id={`${detailsId}-title`} className="flex items-center gap-1.5 text-lg font-extrabold leading-tight">
              <span className="truncate">@{cr.handle}</span>
              {cr.data_checked_at && (
                <span title={c.verified(formatDate(cr.data_checked_at, copy))} className="shrink-0 text-[#2E9D6A]">
                  <IconBadgeCheck className="h-5 w-5" />
                </span>
              )}
            </h2>
            <p className="truncate text-sm text-ink-muted">
              {[cr.display_name, cr.niches.slice(0, 2).map((n) => nicheLabel(n, copy)).join(" · ")].filter(Boolean).join(" — ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? c.saved : c.save}
            title={saved ? c.saved : c.save}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90 ${
              saved ? "border-accent bg-accent text-white" : "border-line bg-white text-ink-muted hover:border-accent/50 hover:text-accent-ink"
            }`}
          >
            <IconHeart filled={saved} className="h-5 w-5" />
          </button>
        </div>

        {/* Главное в одну строку: совпадение, цена от, Алматы */}
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="inline-flex items-center rounded-full px-3 py-1 text-sm font-extrabold" style={fitColors(score)} title={c.fitExplain}>
            {c.fit(score)}
          </span>
          {from != null && (
            <span className="inline-flex items-center rounded-full bg-ink px-3 py-1 text-sm font-bold text-white">
              {c.fromPrice(formatPrice(from))}
            </span>
          )}
          {cr.almaty_share_pct != null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-3 py-1 text-sm font-bold text-[#1D5A94]">
              <IconPin className="h-3.5 w-3.5" />
              {c.almatyShort(formatPct(cr.almaty_share_pct))}
            </span>
          )}
        </div>

        {/* Цифры: компактная строка */}
        <dl className="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl bg-page py-2.5 text-center">
          <Stat label={c.followers} value={orDash(cr.followers, (v) => formatCount(v, copy))} />
          <Stat label={c.reelsViews} value={orDash(cr.avg_reels_views, (v) => formatCount(v, copy))} />
          <Stat label={c.er} value={orDash(cr.er_pct, formatPct)} />
        </dl>

        {/* Почему подходит — коротко */}
        {whyFits && (
          <p className="mt-3 flex gap-2 text-sm leading-relaxed text-ink-muted">
            <IconSparkle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span className={expanded ? "" : "line-clamp-2"}>{whyFits}</span>
          </p>
        )}

        {/* Доверие */}
        {(cr.data_checked_at || match.trust?.replies24h || match.trust?.rating) && (
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
            {cr.data_checked_at && (
              <span className="rounded-full bg-[#DDF3E8] px-2.5 py-1 text-[#1E6B47]">{c.verifiedShort(formatDate(cr.data_checked_at, copy))}</span>
            )}
            {match.trust?.replies24h && <span className="rounded-full bg-[#DDF3E8] px-2.5 py-1 text-[#1E6B47]">{c.replies24h}</span>}
            {match.trust?.rating && (
              <span className="rounded-full bg-[#FFF4D6] px-2.5 py-1 text-[#7A5200]">
                ★ {match.trust.rating.avg.toFixed(1)} · {c.reviews(match.trust.rating.count)}
              </span>
            )}
          </div>
        )}

        {/* Подробнее */}
        {expanded && (
          <div id={detailsId} className="mt-4 space-y-4 border-t border-line pt-4">
            {(prices.length > 0 || detailed.length > 0) && (
              <div>
                <h3 className="text-sm font-bold text-ink-muted">{c.prices}</h3>
                <ul className="mt-1.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                  {detailed.map((k) => (
                    <li key={k} className="flex justify-between gap-2 border-b border-dashed border-line py-1 text-sm">
                      <span className="text-ink-muted">{copy.priceLabels[k]}</span>
                      <span className="font-bold tabular-nums">{formatPrice(cr[k]!)}</span>
                    </li>
                  ))}
                  {prices.map(([fmt, field]) => (
                    <li key={fmt} className="flex justify-between gap-2 border-b border-dashed border-line py-1 text-sm">
                      <span className="text-ink-muted">{copy.formatLabels[fmt]}</span>
                      <span className="font-bold tabular-nums">{formatPrice(cr[field]!)}</span>
                    </li>
                  ))}
                </ul>
                {cr.production_included && (
                  <p className="mt-2 inline-flex rounded-full bg-[#DDF3E8] px-3 py-1 text-xs font-semibold text-[#1E6B47]">{c.productionIncluded}</p>
                )}
              </div>
            )}

            {availability.length > 0 && (
              <p className="rounded-xl bg-[#EEF4FF] px-3 py-2 text-sm">
                <span className="font-bold text-[#1D5A94]">{c.freeDates} </span>
                {availability.join("; ")}
              </p>
            )}

            <dl className="grid grid-cols-2 gap-3 text-sm">
              {audience && (
                <div>
                  <dt className="font-bold text-ink-muted">{c.audience}</dt>
                  <dd className="mt-0.5 font-semibold">{audience}</dd>
                </div>
              )}
              <div>
                <dt className="font-bold text-ink-muted">{c.storiesReach}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">{orDash(cr.stories_reach, (v) => formatCount(v, copy))}</dd>
              </div>
            </dl>

            {parts && (
              <div className="rounded-xl bg-[#F1FAF5] px-4 py-3">
                <h3 className="text-sm font-bold text-[#1E6B47]">{c.partsTitle(score)}</h3>
                <ul className="mt-2 space-y-1.5">
                  {([["niche", 40], ["budget", 20], ["audience", 20], ["almaty", 10], ["er", 10]] as const).map(([k, max]) => (
                    <li key={k} className="grid grid-cols-[1fr_96px_44px] items-center gap-2 text-sm">
                      <span className="text-ink-muted">{c.parts[k]}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-white">
                        <span className="block h-full rounded-full bg-[#2E9D6A]" style={{ width: `${Math.round((parts[k] / max) * 100)}%` }} />
                      </span>
                      <span className="text-right font-semibold tabular-nums">
                        {parts[k]}/{max}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {match.trust?.rating?.last && (
              <p className="text-sm italic text-ink-muted">
                «{match.trust.rating.last}» <span className="not-italic text-ink-faint">{c.reviewSource}</span>
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {safeHttpUrl(cr.instagram_url) && <ExtLink href={safeHttpUrl(cr.instagram_url)!}>{c.instagram}</ExtLink>}
              {safeHttpUrl(cr.tiktok_url) && <ExtLink href={safeHttpUrl(cr.tiktok_url)!}>{c.tiktok}</ExtLink>}
              {safeHttpUrl(cr.past_ad_url) && <ExtLink href={safeHttpUrl(cr.past_ad_url)!}>{c.pastAd}</ExtLink>}
              {match.trust?.proof && <ExtLink href={`/api/proof/${cr.id}`}>{c.proof}</ExtLink>}
            </div>

            {cr.last_post_at && <p className="text-xs text-ink-muted">{c.active(formatDate(cr.last_post_at, copy))}</p>}
          </div>
        )}

        {/* Действия */}
        <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={expanded}
            aria-controls={detailsId}
            className="btn-secondary px-4"
          >
            {expanded ? c.less : c.more}
            <IconChevron className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
          <button type="button" onClick={onContact} className="btn-primary">
            {c.contact}
          </button>
        </div>
      </div>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-2">
      <dd className="text-lg font-extrabold tabular-nums leading-tight">{value}</dd>
      <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">{label}</dt>
    </div>
  );
}

/** Цвет бейджа: от красного (50% и ниже) к зелёному (100%). */
export function fitColors(score: number): { backgroundColor: string; color: string } {
  const t = Math.min(1, Math.max(0, (score - 50) / 50));
  const hue = Math.round(t * 130);
  return { backgroundColor: `hsl(${hue} 75% 91%)`, color: `hsl(${hue} 70% 32%)` };
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  // ссылки приходят из таблицы — пропускаем только http(s) и свои пути
  if (!/^(https?:\/\/|\/api\/)/i.test(href)) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink/40"
    >
      {children}
      <IconExternal />
    </a>
  );
}
