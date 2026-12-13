"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { formatCount, formatDate, formatPrice } from "@/lib/format";
import { nicheLabel } from "@/lib/i18n";
import type { PublicCreator } from "@/lib/types";
import { Avatar, minPrice } from "./CreatorCard";
import { IconArrowRight, IconBadgeCheck, IconPin } from "./Icons";
import { useCopy, useLang } from "./LangProvider";

type Sort = "followers" | "er" | "almaty" | "price";
const SORTS: Sort[] = ["followers", "er", "almaty", "price"];

function sortValue(c: PublicCreator, s: Sort): number {
  if (s === "followers") return c.followers ?? -1;
  if (s === "er") return c.er_pct ?? -1;
  if (s === "almaty") return c.almaty_share_pct ?? -1;
  const p = minPrice(c);
  return p == null ? Number.MAX_SAFE_INTEGER : -p; // дешевле — выше
}

function Hint({ text }: { text: string }) {
  return (
    <span className="group relative ml-1 inline-flex">
      <button type="button" aria-label={text} className="flex h-4 w-4 items-center justify-center rounded-full border border-ink-faint/60 text-[10px] font-bold leading-none text-ink-faint">
        ?
      </button>
      <span role="tooltip" className="pointer-events-none absolute bottom-6 left-1/2 z-20 hidden w-52 -translate-x-1/2 rounded-xl bg-inverse px-3 py-2 text-xs font-medium normal-case leading-snug text-inverse-ink shadow-lift group-hover:block group-focus-within:block">
        {text}
      </span>
    </span>
  );
}

export function Catalog({ creators }: { creators: PublicCreator[] }) {
  const copy = useCopy();
  const lang = useLang();
  const t = copy.catalog;
  const [q, setQ] = useState("");
  const [niche, setNiche] = useState<string>("");
  const [sort, setSort] = useState<Sort>("followers");
  const first = useRef(true);

  useEffect(() => {
    track("catalog_viewed", { count: creators.length, lang });
  }, [creators.length, lang]);

  // фильтр меняется — шлём одно событие (без самого текста поиска: это может быть личное)
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => track("catalog_filtered", { niche: niche || undefined, sort, has_query: q.trim().length > 0 }), 600);
    return () => clearTimeout(id);
  }, [q, niche, sort]);

  const niches = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of creators) for (const n of c.niches ?? []) m.set(n, (m.get(n) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  }, [creators]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/^@/, "");
    return creators
      .filter((c) => !niche || (c.niches ?? []).includes(niche))
      .filter((c) => {
        if (!needle) return true;
        const hay = [c.handle, c.display_name ?? "", ...(c.niches ?? []).map((n) => nicheLabel(n, copy))].join(" ").toLowerCase();
        return hay.includes(needle);
      })
      .sort((a, b) => sortValue(b, sort) - sortValue(a, sort));
  }, [creators, q, niche, sort, copy]);

  return (
    <div className="mt-8">
      <div className="sm:sticky sm:top-16 z-20 -mx-4 border-b border-line/70 bg-page/95 px-4 pb-3 pt-3 backdrop-blur sm:mx-0 sm:rounded-card sm:border sm:px-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
            className="input sm:flex-1"
          />
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-muted">
            <span className="shrink-0">{t.sortLabel}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="input py-2.5">
              {SORTS.map((s) => <option key={s} value={s}>{t.sort[s]}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {["", ...niches].map((n) => (
            <button
              key={n || "all"}
              type="button"
              onClick={() => setNiche(n)}
              aria-pressed={niche === n}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                niche === n ? "border-inverse bg-inverse text-inverse-ink" : "border-line bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              {n ? nicheLabel(n, copy) : t.allNiches}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-5 text-sm font-semibold text-ink-muted">{t.count(list.length)}</p>

      {list.length === 0 ? (
        <p className="card mt-4 p-6 text-ink-muted">
          {t.empty}{" "}
          <Link href="/request" className="font-bold text-accent-ink underline">{t.emptyCta}</Link>
        </p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const from = minPrice(c);
            const wantHref = `/request?like=${encodeURIComponent(c.handle)}${c.niches?.[0] ? `&niche=${encodeURIComponent(c.niches[0])}` : ""}`;
            return (
              <li key={c.id} className="card flex flex-col p-5 transition-shadow hover:shadow-lift">
                <div className="flex items-center gap-3">
                  <Avatar handle={c.handle} url={c.avatar_url} size={52} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 truncate text-lg font-extrabold">
                      <span className="truncate">@{c.handle}</span>
                      {c.verified && <span className="shrink-0 text-ok-strong" title={c.data_checked_at ? copy.card.verifiedShort(formatDate(c.data_checked_at, copy)) : undefined}><IconBadgeCheck className="h-5 w-5" /></span>}
                    </p>
                    {c.display_name && <p className="truncate text-sm text-ink-muted">{c.display_name}</p>}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(c.niches ?? []).slice(0, 3).map((n) => <span key={n} className="chip px-2.5 py-0.5 text-xs">{nicheLabel(n, copy)}</span>)}
                  {c.city && (
                    <span className="inline-flex items-center gap-1 rounded-full px-1 py-0.5 text-xs font-medium text-ink-faint">
                      <IconPin className="h-3.5 w-3.5" />{c.city}
                    </span>
                  )}
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-warm p-3 text-center">
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{t.followers}</dt>
                    <dd className="mt-0.5 text-lg font-extrabold">{c.followers != null ? formatCount(c.followers, copy) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center justify-center text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{t.er}<Hint text={t.erHint} /></dt>
                    <dd className="mt-0.5 text-lg font-extrabold">{c.er_pct != null ? `${c.er_pct}%` : "—"}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center justify-center text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{t.almaty}<Hint text={t.almatyHint} /></dt>
                    <dd className="mt-0.5 text-lg font-extrabold text-ok">{c.almaty_share_pct != null ? `${c.almaty_share_pct}%` : "—"}</dd>
                  </div>
                </dl>

                {from != null && <p className="mt-3 text-sm font-bold">{copy.card.fromPrice(formatPrice(from))}</p>}

                <div className="mt-auto flex gap-2 pt-4">
                  <Link
                    href={`/b/${c.handle}`}
                    onClick={() => track("catalog_action", { action: "profile", creator_id: c.id })}
                    className="btn-secondary btn-sm flex-1"
                  >
                    {t.profile}
                  </Link>
                  <Link
                    href={wantHref}
                    onClick={() => track("catalog_action", { action: "request", creator_id: c.id })}
                    className="btn-primary btn-sm flex-[1.4]"
                  >
                    {t.want}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <section className="mt-10 rounded-card bg-contrast px-6 py-8 text-white sm:px-10">
        <h2 className="text-2xl font-extrabold">{t.ctaTitle}</h2>
        <p className="mt-2 max-w-xl text-white/80">{t.ctaText}</p>
        <Link href="/request" onClick={() => track("business_cta_click", { place: "catalog" })} className="btn-primary mt-5">
          {t.ctaButton}
          <IconArrowRight />
        </Link>
      </section>
      <p className="mt-4 text-sm text-ink-faint">{t.note}</p>
    </div>
  );
}
