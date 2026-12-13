"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getRequestContact, markResultsViewed, saveRecentResult, secondsFromLanding, track } from "@/lib/analytics";
import { RecentResults } from "./RecentResults";
import { useCopy } from "./LangProvider";
import { formatPrice, pluralRu } from "@/lib/format";
import { nicheLabel } from "@/lib/i18n";
import type { PublicMatch, PublicRequest } from "@/lib/types";
import { ContactModal, type ContactTarget } from "./ContactModal";
import { CreatorCard } from "./CreatorCard";
import { IconCheck, IconHeart, IconSearch } from "./Icons";

/** Сохранённые блогеры (♥) по каждой подборке — только на этом устройстве. */
const savedKey = (requestId: string) => `am_saved_${requestId}`;
function loadSaved(requestId: string): string[] {
  try {
    const raw = localStorage.getItem(savedKey(requestId));
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function storeSaved(requestId: string, ids: string[]) {
  try {
    localStorage.setItem(savedKey(requestId), JSON.stringify(ids));
  } catch {
    /* приватный режим: сохраняем только в памяти */
  }
}


export function ResultsView({ request, matches }: { request: PublicRequest; matches: PublicMatch[] }) {
  const copy = useCopy();
  const r = copy.results;
  const n = matches.length;
  const [contactTarget, setContactTarget] = useState<ContactTarget | null>(null);
  const [businessContact, setBusinessContact] = useState<string>(copy.contactFallback);
  const [saved, setSaved] = useState<string[]>([]);
  const [tab, setTab] = useState<"all" | "saved">("all");

  useEffect(() => {
    setSaved(loadSaved(request.id));
  }, [request.id]);

  const toggleSave = (m: PublicMatch) => {
    setSaved((prev) => {
      const isSaved = prev.includes(m.creator.id);
      const next = isSaved ? prev.filter((x) => x !== m.creator.id) : [...prev, m.creator.id];
      storeSaved(request.id, next);
      track("creator_saved", { creator_id: m.creator.id, rank: m.rank, saved: !isSaved }, request.id);
      return next;
    });
  };
  const savedCount = matches.filter((m) => saved.includes(m.creator.id)).length;
  const shown = tab === "saved" ? matches.filter((m) => saved.includes(m.creator.id)) : matches;

  useEffect(() => {
    const saved = getRequestContact(request.id);
    if (saved) setBusinessContact(saved);
    saveRecentResult({ id: request.id, product: request.product, at: new Date().toISOString() });
    if (markResultsViewed(request.id)) {
      track("results_viewed", { matches_count: n }, request.id);
      track("time_to_results", { seconds_from_landing: secondsFromLanding() }, request.id);
    }
  }, [request.id, request.product, n]);

  const closeModal = useCallback(() => setContactTarget(null), []);

  return (
    <>
      {n > 0 ? (
        <header>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            {r.h1(n, pluralRu(n, r.bloggerForms))}
          </h1>
          <p className="mt-3 text-lg text-ink-muted">{r.subtitle}</p>
          {/* A8, Версия B: объясняем, как считается процент (замечание T5) */}
          <details className="mt-3 max-w-2xl rounded-xl border border-line bg-surface px-4 py-3 text-sm">
            <summary className="cursor-pointer font-bold text-ink">{copy.card.fitHow}</summary>
            <p className="mt-2 leading-relaxed text-ink-muted">{copy.card.fitExplain}</p>
          </details>
          <RequestSummary request={request} />
        </header>
      ) : (
        <EmptyState requestId={request.id} contact={businessContact} />
      )}

      {n > 0 && (
        <div className="sticky top-[64px] z-10 -mx-4 mt-6 bg-page/90 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0">
          <div role="tablist" className="inline-flex rounded-full border border-line bg-surface p-1 text-sm font-bold">
            {(["all", "saved"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`h-9 rounded-full px-4 transition-colors ${tab === t ? "bg-inverse text-inverse-ink" : "text-ink-muted hover:text-ink"}`}
              >
                {t === "all" ? r.tabAll(n) : r.tabSaved(savedCount)}
              </button>
            ))}
          </div>
        </div>
      )}

      {n > 0 && tab === "saved" && savedCount === 0 && (
        <p className="mt-4 rounded-card border-2 border-dashed border-line bg-surface p-6 text-center text-ink-muted">
          <IconHeart className="mx-auto mb-2 h-7 w-7 text-accent" />
          {r.savedEmpty}
        </p>
      )}

      {n > 0 && (
        <ol className="mt-4 space-y-4">
          {shown.map((m) => (
            <li key={m.creator.id}>
              <CreatorCard
                match={m}
                saved={saved.includes(m.creator.id)}
                onToggleSave={() => toggleSave(m)}
                onOpen={() => track("card_opened", { creator_id: m.creator.id, rank: m.rank }, request.id)}
                onContact={() => {
                  track("contact_clicked", { creator_id: m.creator.id, rank: m.rank }, request.id);
                  setContactTarget({ creatorId: m.creator.id, handle: m.creator.handle, rank: m.rank });
                }}
              />
            </li>
          ))}
        </ol>
      )}

      {(n === 1 || n === 2) && (
        <div className="mt-6 rounded-card border-2 border-dashed border-accent/50 bg-accent-soft p-5 sm:p-6">
          <p className="font-semibold leading-relaxed">{copy.manual.banner}</p>
          <ManualRequest requestId={request.id} contact={businessContact} className="mt-4" />
          <RecentResults exclude={request.id} className="mt-6" />
        </div>
      )}

      {n > 0 && savedCount > 0 && tab === "all" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 px-4 py-3 shadow-lift backdrop-blur sm:bottom-4 sm:left-1/2 sm:right-auto sm:w-[480px] sm:-translate-x-1/2 sm:rounded-full sm:border sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-bold">
              <IconHeart filled className="h-5 w-5 text-accent" />
              {r.savedBar(savedCount)}
            </span>
            <button
              type="button"
              onClick={() => {
                setTab("saved");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="btn-primary btn-sm"
            >
              {r.savedShow}
            </button>
          </div>
        </div>
      )}

      {/* место под нижнюю панель «Сохранено», чтобы она не закрывала кнопки */}
      {n > 0 && savedCount > 0 && tab === "all" && <div aria-hidden className="h-24 sm:h-20" />}

      {contactTarget && (
        <ContactModal
          target={contactTarget}
          requestId={request.id}
          businessContact={businessContact}
          onClose={closeModal}
        />
      )}
    </>
  );
}

function RequestSummary({ request }: { request: PublicRequest }) {
  const copy = useCopy();
  const r = copy.results;
  const chips = [
    ...request.niches.map((x) => nicheLabel(x, copy)),
    request.budget_min === 0 && request.budget_max >= 500_000
      ? r.budgetAny
      : `${r.summaryBudget(formatPrice(request.budget_min).replace(/ ₸$/, ""), formatPrice(request.budget_max))}`,
    `${r.summaryGender[request.gender]}, ${r.summaryAge(request.age_from, request.age_to)}`,
  ];
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <span key={c} className="chip bg-surface shadow-soft">
          {c}
        </span>
      ))}
      <Link
        href="/request?edit=1"
        className="ml-1 inline-flex min-h-[40px] items-center text-sm font-bold text-accent-ink underline underline-offset-4"
      >
        {r.editRequest}
      </Link>
    </div>
  );
}

function EmptyState({ requestId, contact }: { requestId: string; contact: string }) {
  const copy = useCopy();
  const e = copy.empty;
  return (
    <section className="card flex flex-col items-center px-5 py-10 text-center sm:px-10" aria-labelledby="empty-title">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
        <IconSearch className="h-8 w-8" />
      </span>
      <h1 id="empty-title" className="mt-5 text-2xl font-extrabold sm:text-3xl">
        {e.title}
      </h1>
      <p className="mt-3 max-w-lg leading-relaxed text-ink-muted">{e.text}</p>
      <ManualRequest
        requestId={requestId}
        contact={contact}
        className="mt-7 flex w-full flex-col items-center"
        extra={
          <Link href="/request?edit=1" className="btn-secondary w-full xs:w-auto">
            {e.edit}
          </Link>
        }
      />
    </section>
  );
}

function ManualRequest({
  requestId,
  contact,
  className = "",
  extra,
}: {
  requestId: string;
  contact: string;
  className?: string;
  extra?: React.ReactNode;
}) {
  const copy = useCopy();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function send() {
    setState("sending");
    try {
      const res = await fetch("/api/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId }),
      });
      if (!res.ok) throw new Error();
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className={`${className} flex items-start gap-2 font-semibold text-ok`}>
        <IconCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{copy.manual.done(contact)}</span>
      </p>
    );
  }

  return (
    <div className={className}>
      <div className="flex w-full flex-col gap-3 xs:w-auto xs:flex-row">
        <button type="button" onClick={send} disabled={state === "sending"} className="btn-primary w-full xs:w-auto">
          {state === "sending" ? copy.manual.sending : copy.manual.button}
        </button>
        {extra}
      </div>
      {state === "error" && (
        <p role="alert" className="mt-3 text-sm font-semibold text-accent-ink">
          {copy.errors.server}
        </p>
      )}
    </div>
  );
}
