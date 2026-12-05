"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { postJson } from "@/components/creator/ui";
import type { AdminBusinessRequest, AdminCreator, ContactStatus, CrmNote } from "@/lib/adminData";
import type { CreatorProfile, PendingItem } from "@/lib/creatorData";
import { CRM_OWNERS } from "@/lib/creatorValidation";
import { CONTACT_LABEL, ContactRow, ResetPassword, Review, STATUS, fmtDate, n } from "./AdminParts";

// ─── helpers ──────────────────────────────────────────────────────────
type Tab = "overview" | "deals" | "businesses" | "bloggers" | "review";
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Сегодня" },
  { id: "deals", label: "Сделки" },
  { id: "businesses", label: "Бизнесы" },
  { id: "bloggers", label: "Блогеры" },
  { id: "review", label: "Проверка" },
];
const OPEN: ContactStatus[] = ["new", "checking", "available"];
const PIPE: ContactStatus[] = ["new", "checking", "available", "intro_sent", "deal"];
const CLOSED: ContactStatus[] = ["unavailable", "no_deal"];
const STATUS_COLOR: Record<ContactStatus, string> = {
  new: "bg-[#FDE7E3] text-[#A3321F]",
  checking: "bg-[#FFF2D6] text-[#8A5A00]",
  available: "bg-[#E6F0FF] text-[#1D4E9A]",
  intro_sent: "bg-[#EEE8FF] text-[#5B3BB0]",
  deal: "bg-[#DFF3E7] text-[#1E6B47]",
  unavailable: "bg-[#F1F1F1] text-[#666]",
  no_deal: "bg-[#F1F1F1] text-[#666]",
};
const DAY = 86_400_000;
const todayIso = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10); // Алматы UTC+5
const addDays = (d: number) => new Date(Date.now() + 5 * 3600_000 + d * DAY).toISOString().slice(0, 10);
const hoursAgo = (iso: string) => (Date.now() - Date.parse(iso)) / 3600_000;
function ago(iso: string) {
  const h = hoursAgo(iso);
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} мин назад`;
  if (h < 24) return `${Math.round(h)} ч назад`;
  return `${Math.round(h / 24)} дн назад`;
}
function contactLink(contact: string | null): { href: string; label: string } | null {
  if (!contact) return null;
  const c = contact.trim();
  const tg = c.match(/^(?:@|https?:\/\/t\.me\/|t\.me\/)([A-Za-z0-9_]{4,32})$/);
  if (tg) return { href: `https://t.me/${tg[1]}`, label: "Telegram" };
  const digits = c.replace(/\D/g, "");
  if (digits.length >= 10 && digits.length <= 12) return { href: `https://wa.me/${digits.replace(/^8(?=\d{10}$)/, "7")}`, label: "WhatsApp" };
  return null;
}
const bizName = (r: AdminBusinessRequest) => r.business_name || r.product;
function lastStatus(r: AdminBusinessRequest): ContactStatus | null {
  if (!r.contacts.length) return null;
  return [...r.contacts].sort((a, b) => b.created_at.localeCompare(a.created_at))[0].status;
}

function useMe(): [string, (v: string) => void] {
  const [me, setMe] = useState("");
  useEffect(() => {
    try {
      setMe(localStorage.getItem("admatch-admin-me") ?? "");
    } catch {}
  }, []);
  return [
    me,
    (v: string) => {
      setMe(v);
      try {
        localStorage.setItem("admatch-admin-me", v);
      } catch {}
    },
  ];
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="rounded-md border border-line px-2 py-0.5 text-xs font-semibold hover:bg-[#F5F2EE]"
      onClick={async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        } catch {}
      }}
    >
      {done ? "Скопировано" : "Копировать"}
    </button>
  );
}

function ContactActions({ contact }: { contact: string | null }) {
  if (!contact) return <span className="text-ink-faint">не оставил</span>;
  const link = contactLink(contact);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="font-semibold">{contact}</span>
      <CopyButton text={contact} />
      {link && (
        <a href={link.href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="rounded-md bg-[#1F2A44] px-2 py-0.5 text-xs font-semibold text-white">
          {link.label}
        </a>
      )}
    </span>
  );
}

function Pill({ s }: { s: ContactStatus }) {
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_COLOR[s]}`}>{CONTACT_LABEL[s]}</span>;
}

// ─── shell ────────────────────────────────────────────────────────────
export function AdminPanel(props: {
  pending: PendingItem[];
  stale: CreatorProfile[];
  creators: CreatorProfile[];
  requests: AdminBusinessRequest[];
  notes: CrmNote[];
  allCreators: AdminCreator[];
  crmReady: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [open, setOpen] = useState<string | null>(null);
  const [me, setMe] = useMe();

  useEffect(() => {
    const h = location.hash.replace("#", "") as Tab;
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);
  function go(t: Tab) {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
  }
  // Автообновление раз в минуту, чтобы новые заявки появлялись сами.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !open) router.refresh();
    }, 60_000);
    return () => clearInterval(t);
  }, [router, open]);

  async function logout() {
    await postJson("/api/admin/logout", {});
    router.refresh();
  }
  const newCount = props.requests.flatMap((r) => r.contacts).filter((c) => c.status === "new").length;
  const opened = props.requests.find((r) => r.id === open) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">AdMatch CRM</h1>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="crm-me" className="text-ink-muted">Я:</label>
          <select id="crm-me" className="input w-auto py-1" value={me} onChange={(e) => setMe(e.target.value)}>
            <option value="">выберите</option>
            {CRM_OWNERS.map((o) => <option key={o}>{o}</option>)}
          </select>
          <button onClick={() => router.refresh()} className="btn-secondary btn-sm">Обновить</button>
          <button onClick={logout} className="btn-secondary btn-sm">Выйти</button>
        </div>
      </div>

      {!props.crmReady && (
        <p className="rounded-xl bg-[#FFF2D6] px-4 py-3 text-sm font-semibold text-[#8A5A00]">
          Запустите в Supabase файл 0005_crm.sql: без него не сохранятся заметки, ответственный, дата следующего шага и архив.
        </p>
      )}

      <nav className="sticky top-0 z-10 -mx-1 flex gap-1 overflow-x-auto bg-[#FAF8F6] px-1 py-2" aria-label="Разделы">
        {TABS.map((t) => {
          const badge = t.id === "deals" ? newCount : t.id === "review" ? props.pending.length : 0;
          return (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors ${tab === t.id ? "bg-[#1F2A44] text-white" : "bg-white text-ink hover:bg-[#F0ECE6]"}`}
            >
              {t.label}
              {badge > 0 && <span className="ml-1.5 rounded-full bg-[#C2412D] px-1.5 text-xs text-white">{badge}</span>}
            </button>
          );
        })}
      </nav>

      {tab === "overview" && <Overview {...props} onOpen={setOpen} go={go} />}
      {tab === "deals" && <Deals requests={props.requests} onOpen={setOpen} />}
      {tab === "businesses" && <Businesses requests={props.requests} notes={props.notes} onOpen={setOpen} />}
      {tab === "bloggers" && <Bloggers creators={props.allCreators} cabinet={props.creators} />}
      {tab === "review" && <ReviewTab pending={props.pending} stale={props.stale} />}

      {opened && <BusinessDrawer r={opened} notes={props.notes.filter((x) => x.request_id === opened.id)} me={me} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ─── Сегодня ──────────────────────────────────────────────────────────
function Overview({ requests, pending, stale, onOpen, go }: { requests: AdminBusinessRequest[]; pending: PendingItem[]; stale: CreatorProfile[]; onOpen: (id: string) => void; go: (t: Tab) => void }) {
  const live = requests.filter((r) => !r.archived);
  const week = Date.now() - 7 * DAY;
  const contacts = live.flatMap((r) => r.contacts.map((c) => ({ ...c, r })));
  const deals = contacts.filter((c) => c.status === "deal");
  const sum = deals.reduce((a, c) => a + (c.deal_amount ?? 0), 0);
  const tiles = [
    { label: "Бизнесов за 7 дней", value: live.filter((r) => Date.parse(r.created_at) > week).length },
    { label: "Заявок блогерам за 7 дней", value: contacts.filter((c) => Date.parse(c.created_at) > week).length },
    { label: "В работе", value: contacts.filter((c) => OPEN.includes(c.status)).length },
    { label: "Сделок", value: deals.length },
    { label: "Комиссия 10%", value: `${n(Math.round(sum * 0.1))} ₸` },
  ];
  const today = todayIso();
  const late = contacts.filter((c) => c.status === "new" && hoursAgo(c.created_at) > 2).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const follow = live.filter((r) => r.follow_up_at && r.follow_up_at <= today).sort((a, b) => (a.follow_up_at ?? "").localeCompare(b.follow_up_at ?? ""));
  const noReq = live.filter((r) => r.contacts.length === 0 && r.contact && hoursAgo(r.created_at) < 72 && !follow.includes(r));
  const funnel = [
    { label: "Заполнили форму", v: live.length },
    { label: "Отправили заявку", v: live.filter((r) => r.contacts.length).length },
    { label: "Познакомили", v: live.filter((r) => r.contacts.some((c) => c.status === "intro_sent" || c.status === "deal")).length },
    { label: "Сделка", v: live.filter((r) => r.contacts.some((c) => c.status === "deal")).length },
  ];
  const max = Math.max(1, funnel[0].v);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="card p-4">
            <div className="text-2xl font-extrabold tabular-nums">{t.value}</div>
            <div className="mt-1 text-xs font-semibold text-ink-muted">{t.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-lg font-extrabold">Нужно сделать</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {late.map((c) => (
              <li key={c.id}>
                <button onClick={() => onOpen(c.r.id)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-[#F5F2EE]">
                  <span>
                    <b className={hoursAgo(c.created_at) > 24 ? "text-[#A3321F]" : ""}>Ответить: {bizName(c.r)}</b> → @{c.creator_handle}
                  </span>
                  <span className="whitespace-nowrap text-xs text-ink-faint">{ago(c.created_at)}</span>
                </button>
              </li>
            ))}
            {follow.map((r) => (
              <li key={r.id}>
                <button onClick={() => onOpen(r.id)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-[#F5F2EE]">
                  <span><b>Связаться: {bizName(r)}</b>{r.crm_owner ? ` · ${r.crm_owner}` : ""}</span>
                  <span className={`whitespace-nowrap text-xs ${r.follow_up_at! < today ? "font-bold text-[#A3321F]" : "text-ink-faint"}`}>{r.follow_up_at === today ? "сегодня" : `просрочено с ${r.follow_up_at}`}</span>
                </button>
              </li>
            ))}
            {noReq.map((r) => (
              <li key={r.id}>
                <button onClick={() => onOpen(r.id)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-[#F5F2EE]">
                  <span>Помочь выбрать: {bizName(r)} <span className="text-ink-faint">(смотрел подборку, оставил контакт)</span></span>
                  <span className="whitespace-nowrap text-xs text-ink-faint">{ago(r.created_at)}</span>
                </button>
              </li>
            ))}
            {pending.length > 0 && (
              <li>
                <button onClick={() => go("review")} className="w-full rounded-lg px-3 py-2 text-left hover:bg-[#F5F2EE]"><b>Проверить статистику блогеров: {pending.length}</b></button>
              </li>
            )}
            {stale.length > 0 && (
              <li>
                <button onClick={() => go("review")} className="w-full rounded-lg px-3 py-2 text-left hover:bg-[#F5F2EE]">Попросить обновить статистику: {stale.length}</button>
              </li>
            )}
            {!late.length && !follow.length && !noReq.length && !pending.length && !stale.length && <li className="px-3 text-ink-muted">Всё сделано 🎉</li>}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="text-lg font-extrabold">Воронка</h2>
          <div className="mt-4 space-y-3">
            {funnel.map((f) => (
              <div key={f.label}>
                <div className="flex justify-between text-sm"><span>{f.label}</span><b className="tabular-nums">{f.v}</b></div>
                <div className="mt-1 h-2.5 rounded-full bg-[#F0ECE6]"><div className="h-2.5 rounded-full bg-[#1F2A44]" style={{ width: `${(f.v / max) * 100}%` }} /></div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-ink-faint">Без архивных бизнесов. Тестовые заявки лучше отправить в архив.</p>
        </section>
      </div>
    </div>
  );
}

// ─── Сделки (канбан) ──────────────────────────────────────────────────
function Deals({ requests, onOpen }: { requests: AdminBusinessRequest[]; onOpen: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const router = useRouter();
  const cards = requests
    .filter((r) => !r.archived && (!owner || r.crm_owner === owner))
    .flatMap((r) => r.contacts.map((c) => ({ c, r })))
    .filter(({ c, r }) => !q || `${bizName(r)} ${r.product} ${r.contact ?? ""} ${c.creator_handle ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  const cols = showClosed ? [...PIPE, ...CLOSED] : PIPE;

  async function move(id: string, status: ContactStatus) {
    const r = await postJson("/api/admin/request-status", { id, status, dealAmount: null });
    if (r.ok) router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs py-2" placeholder="Поиск: бизнес, блогер, контакт" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto py-2" value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Ответственный">
          <option value="">Все ответственные</option>
          {CRM_OWNERS.map((o) => <option key={o}>{o}</option>)}
        </select>
        <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} /> Показать закрытые</label>
      </div>
      <div className="-mx-4 overflow-x-auto px-4 pb-2">
        <div className="flex gap-3" style={{ minWidth: cols.length * 250 }}>
          {cols.map((s) => {
            const list = cards.filter(({ c }) => c.status === s).sort((a, b) => a.c.created_at.localeCompare(b.c.created_at));
            const sum = list.reduce((a, { c }) => a + (c.deal_amount ?? 0), 0);
            return (
              <div key={s} className="w-[250px] shrink-0 rounded-2xl bg-[#F3EFE9] p-2">
                <div className="flex items-center justify-between px-2 py-1">
                  <Pill s={s} />
                  <span className="text-xs font-bold text-ink-muted">{list.length}{s === "deal" && sum ? ` · ${n(sum)} ₸` : ""}</span>
                </div>
                <div className="mt-2 space-y-2">
                  {list.map(({ c, r }) => {
                    const overdue = s === "new" && hoursAgo(c.created_at) > 24;
                    return (
                      <div key={c.id} className={`cursor-pointer rounded-xl bg-white p-3 text-sm shadow-soft ${overdue ? "ring-2 ring-[#C2412D]" : ""}`} onClick={() => onOpen(r.id)}>
                        <div className="font-bold">{bizName(r)}</div>
                        <div className="text-ink-muted">→ @{c.creator_handle ?? "?"}</div>
                        <div className="mt-1 flex items-center justify-between text-xs text-ink-faint">
                          <span>{ago(c.created_at)}</span>
                          {r.crm_owner && <span className="rounded bg-[#F0ECE6] px-1.5 font-semibold text-ink-muted">{r.crm_owner}</span>}
                        </div>
                        <select
                          className="input mt-2 w-full py-1 text-xs"
                          value={c.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => move(c.id, e.target.value as ContactStatus)}
                          aria-label="Перенести"
                        >
                          {(Object.keys(CONTACT_LABEL) as ContactStatus[]).map((k) => <option key={k} value={k}>{CONTACT_LABEL[k]}</option>)}
                        </select>
                      </div>
                    );
                  })}
                  {list.length === 0 && <p className="px-2 py-3 text-xs text-ink-faint">Пусто</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-ink-faint">Красная рамка: заявка без ответа больше 24 часов. Сумму сделки и отзыв впишите в карточке бизнеса.</p>
    </div>
  );
}

// ─── Бизнесы ──────────────────────────────────────────────────────────
type BizFilter = "all" | "with" | "without" | "due" | "archived";
function Businesses({ requests, notes, onOpen }: { requests: AdminBusinessRequest[]; notes: CrmNote[]; onOpen: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<BizFilter>("all");
  const [owner, setOwner] = useState("");
  const today = todayIso();
  const list = useMemo(
    () =>
      requests.filter((r) => {
        if (f === "archived" ? !r.archived : r.archived) return false;
        if (f === "with" && !r.contacts.length) return false;
        if (f === "without" && r.contacts.length) return false;
        if (f === "due" && !(r.follow_up_at && r.follow_up_at <= today)) return false;
        if (owner && r.crm_owner !== owner) return false;
        if (q && !`${bizName(r)} ${r.product} ${r.contact ?? ""} ${r.niches.join(" ")}`.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [requests, f, owner, q, today],
  );

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Дата", "Бизнес", "Что продвигает", "Ниши", "Бюджет от", "Бюджет до", "Контакт", "Ответственный", "След. шаг", "Заявок", "Последний статус", "Сумма сделок", "Заметки"]];
    for (const r of list) {
      const st = lastStatus(r);
      rows.push([
        r.created_at.slice(0, 10), bizName(r), r.product, r.niches.join(", "), String(r.budget_min ?? ""), String(r.budget_max ?? ""), r.contact ?? "",
        r.crm_owner ?? "", r.follow_up_at ?? "", String(r.contacts.length), st ? CONTACT_LABEL[st] : "",
        String(r.contacts.reduce((a, c) => a + (c.status === "deal" ? c.deal_amount ?? 0 : 0), 0)),
        notes.filter((x) => x.request_id === r.id).map((x) => x.body).join(" | "),
      ]);
    }
    const blob = new Blob(["﻿" + rows.map((r) => r.map(esc).join(";")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `admatch-businesses-${today}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const FILTERS: [BizFilter, string][] = [["all", "Все"], ["with", "С заявкой"], ["without", "Без заявки"], ["due", "Связаться сегодня"], ["archived", "Архив"]];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs py-2" placeholder="Поиск: название, контакт, ниша" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto py-2" value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Ответственный">
          <option value="">Все ответственные</option>
          {CRM_OWNERS.map((o) => <option key={o}>{o}</option>)}
        </select>
        <button onClick={exportCsv} className="btn-secondary btn-sm ml-auto">Скачать CSV</button>
      </div>
      <div className="flex flex-wrap gap-1">
        {FILTERS.map(([id, label]) => (
          <button key={id} onClick={() => setF(id)} className={`rounded-full px-3 py-1 text-sm font-semibold ${f === id ? "bg-[#1F2A44] text-white" : "bg-white hover:bg-[#F0ECE6]"}`}>{label}</button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-[#F5F2EE] text-xs uppercase tracking-wide text-ink-muted">
            <tr><th className="px-3 py-2">Бизнес</th><th>Контакт</th><th>Статус</th><th>Ответственный</th><th>След. шаг</th><th className="pr-3">Создан</th></tr>
          </thead>
          <tbody>
            {list.map((r) => {
              const st = lastStatus(r);
              const due = r.follow_up_at && r.follow_up_at <= today;
              return (
                <tr key={r.id} className="cursor-pointer border-t border-line/60 hover:bg-[#FBF9F6]" onClick={() => onOpen(r.id)}>
                  <td className="px-3 py-2.5">
                    <div className="font-bold">{bizName(r)}</div>
                    <div className="text-xs text-ink-faint">{r.niches.join(", ")}{r.contacts.length ? ` · заявок: ${r.contacts.length}` : ""}</div>
                  </td>
                  <td><ContactActions contact={r.contact} /></td>
                  <td>{st ? <Pill s={st} /> : <span className="text-xs text-ink-faint">без заявки</span>}</td>
                  <td>{r.crm_owner ?? <span className="text-ink-faint">—</span>}</td>
                  <td className={due ? "font-bold text-[#A3321F]" : ""}>{r.follow_up_at ?? "—"}</td>
                  <td className="whitespace-nowrap pr-3 text-ink-faint">{ago(r.created_at)}</td>
                </tr>
              );
            })}
            {list.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-ink-muted">Ничего не найдено</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Карточка бизнеса ─────────────────────────────────────────────────
function BusinessDrawer({ r, notes, me, onClose }: { r: AdminBusinessRequest; notes: CrmNote[]; me: string; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(r.business_name ?? "");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  async function save(patch: Record<string, unknown>) {
    setMsg("Сохраняем…");
    const res = await postJson("/api/admin/business", { id: r.id, ...patch });
    setMsg(res.ok ? "Сохранено" : String(res.data.error ?? "Ошибка"));
    if (res.ok) router.refresh();
  }
  async function addNote() {
    if (!note.trim()) return;
    const res = await postJson("/api/admin/note", { request_id: r.id, author: me, body: note });
    if (res.ok) {
      setNote("");
      router.refresh();
    } else setMsg(String(res.data.error ?? "Ошибка"));
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <aside
        className="h-full w-full max-w-xl overflow-y-auto bg-[#FAF8F6] p-5 shadow-2xl sm:p-6"
        style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`Бизнес ${bizName(r)}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold">{bizName(r)}</h2>
            <p className="text-sm text-ink-muted">Пришёл {fmtDate(r.created_at)} · {ago(r.created_at)}</p>
          </div>
          <button onClick={onClose} className="btn-secondary btn-sm" aria-label="Закрыть">✕</button>
        </div>

        <section className="card mt-4 space-y-3 p-4 text-sm">
          <div><ContactActions contact={r.contact} /></div>
          <div className="text-ink-muted">
            <b className="text-ink">Запрос:</b> {r.product}
            <br />
            {r.niches.join(", ") || "ниши не выбраны"} · бюджет {r.budget_min == null && r.budget_max == null ? "не указан" : `${n(r.budget_min)}–${n(r.budget_max)} ₸`}
          </div>
        </section>

        <section className="card mt-4 grid gap-3 p-4 text-sm sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-1 block font-semibold">Название бизнеса</span>
            <span className="flex gap-2">
              <input className="input py-2" value={name} maxLength={120} placeholder="Например: Кофейня «Утро»" onChange={(e) => setName(e.target.value)} />
              <button className="btn-secondary btn-sm" onClick={() => save({ business_name: name.trim() || null })}>OK</button>
            </span>
          </label>
          <label>
            <span className="mb-1 block font-semibold">Ответственный</span>
            <select className="input py-2" value={r.crm_owner ?? ""} onChange={(e) => save({ crm_owner: e.target.value || null })}>
              <option value="">не назначен</option>
              {CRM_OWNERS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-1 block font-semibold">Следующий шаг</span>
            <input type="date" className="input py-2" value={r.follow_up_at ?? ""} onChange={(e) => save({ follow_up_at: e.target.value || null })} />
          </label>
          <div className="flex flex-wrap gap-1 sm:col-span-2">
            {[["Сегодня", 0], ["Завтра", 1], ["+3 дня", 3], ["+неделя", 7]].map(([l, d]) => (
              <button key={l} className="rounded-full bg-white px-3 py-1 text-xs font-semibold shadow-soft hover:bg-[#F0ECE6]" onClick={() => save({ follow_up_at: addDays(d as number) })}>{l}</button>
            ))}
            {r.follow_up_at && <button className="rounded-full px-3 py-1 text-xs text-ink-muted underline" onClick={() => save({ follow_up_at: null })}>убрать дату</button>}
            <button className="ml-auto rounded-full px-3 py-1 text-xs font-semibold text-ink-muted underline" onClick={() => save({ archived: !r.archived })}>
              {r.archived ? "Вернуть из архива" : "В архив"}
            </button>
          </div>
          {msg && <p className="text-xs text-ink-muted sm:col-span-2">{msg}</p>}
        </section>

        <section className="mt-4">
          <h3 className="font-extrabold">Заявки блогерам · {r.contacts.length}</h3>
          {r.contacts.length === 0 ? (
            <p className="mt-2 text-sm text-ink-faint">Посмотрел подборку, заявку не отправил. Можно написать и помочь выбрать.</p>
          ) : (
            <ul className="mt-2 space-y-2">{r.contacts.map((c) => <ContactRow key={c.id} c={c} />)}</ul>
          )}
        </section>

        <section className="mt-5">
          <h3 className="font-extrabold">Заметки</h3>
          <div className="mt-2 flex gap-2">
            <textarea
              className="input min-h-[70px] py-2 text-sm"
              placeholder={me ? "Что обсудили, о чём договорились…" : "Сначала выберите вверху, кто вы"}
              value={note}
              maxLength={2000}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && addNote()}
            />
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-ink-faint">Ctrl/⌘ + Enter, чтобы сохранить</span>
            <button className="btn-primary btn-sm" onClick={addNote} disabled={!note.trim()}>Добавить</button>
          </div>
          <ol className="mt-3 space-y-2">
            {notes.map((x) => (
              <li key={x.id} className="rounded-xl bg-white p-3 text-sm shadow-soft">
                <div className="text-xs text-ink-faint">{x.author ?? "без автора"} · {fmtDate(x.created_at)}</div>
                <p className="mt-1 whitespace-pre-wrap">{x.body}</p>
              </li>
            ))}
            {notes.length === 0 && <li className="text-sm text-ink-faint">Заметок пока нет.</li>}
          </ol>
        </section>
      </aside>
    </div>
  );
}

// ─── Блогеры ──────────────────────────────────────────────────────────
type BlogFilter = "real" | "test" | "hidden" | "pending" | "all";
function Bloggers({ creators, cabinet }: { creators: AdminCreator[]; cabinet: CreatorProfile[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [f, setF] = useState<BlogFilter>("real");
  const hasCabinet = new Set(cabinet.map((c) => c.id));
  const list = creators.filter((c) => {
    if (f === "real" && c.is_test) return false;
    if (f === "test" && !c.is_test) return false;
    if (f === "hidden" && c.active !== false) return false;
    if (f === "pending" && c.status !== "pending") return false;
    return !q || `${c.handle} ${c.display_name ?? ""} ${c.niches.join(" ")} ${c.contact ?? ""}`.toLowerCase().includes(q.toLowerCase());
  });
  const realLive = creators.filter((c) => !c.is_test && c.active !== false && c.verified).length;

  async function toggle(c: AdminCreator) {
    const r = await postJson("/api/admin/creator-visibility", { id: c.id, active: c.active === false });
    if (r.ok) router.refresh();
  }
  const FILTERS: [BlogFilter, string][] = [["real", "Реальные"], ["pending", "На проверке"], ["hidden", "Скрытые"], ["test", "Тестовые"], ["all", "Все"]];
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">Реальных проверенных блогеров в подборке: <b className="text-ink">{realLive}</b></p>
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs py-2" placeholder="Поиск: ник, ниша, контакт" value={q} onChange={(e) => setQ(e.target.value)} />
        {FILTERS.map(([id, label]) => (
          <button key={id} onClick={() => setF(id)} className={`rounded-full px-3 py-1 text-sm font-semibold ${f === id ? "bg-[#1F2A44] text-white" : "bg-white hover:bg-[#F0ECE6]"}`}>{label}</button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-[#F5F2EE] text-xs uppercase tracking-wide text-ink-muted">
            <tr><th className="px-3 py-2">Блогер</th><th>Ниши</th><th>Подписчики</th><th>Статус</th><th>Проверено</th><th>Контакт</th><th className="pr-3" /></tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} className={`border-t border-line/60 ${c.active === false ? "opacity-50" : ""}`}>
                <td className="px-3 py-2.5">
                  <a href={`https://instagram.com/${c.handle}`} target="_blank" rel="noopener noreferrer" className="font-bold hover:underline">@{c.handle}</a>
                  {c.is_test && <span className="ml-1 rounded bg-[#F0ECE6] px-1 text-xs">тест</span>}
                  <div className="text-xs text-ink-faint">{c.display_name}</div>
                </td>
                <td className="text-xs">{c.niches.join(", ")}</td>
                <td className="tabular-nums">{n(c.followers)}</td>
                <td>{c.status ? STATUS[c.status] ?? c.status : "—"}{c.verified ? " ✓" : ""}</td>
                <td className="text-xs">{c.data_checked_at ?? "—"}</td>
                <td>{c.contact ? <ContactActions contact={c.contact} /> : "—"}</td>
                <td className="space-x-2 whitespace-nowrap pr-3 text-right">
                  <button className="btn-secondary btn-sm" onClick={() => toggle(c)}>{c.active === false ? "Показать" : "Скрыть"}</button>
                  {hasCabinet.has(c.id) && <ResetPassword creatorId={c.id} handle={c.handle} />}
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-ink-muted">Ничего не найдено</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-faint">«Скрыть» убирает блогера из подборки для бизнеса, данные не удаляются.</p>
    </div>
  );
}

// ─── Проверка ─────────────────────────────────────────────────────────
function ReviewTab({ pending, stale }: { pending: PendingItem[]; stale: CreatorProfile[] }) {
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-extrabold">Статистика на проверку · {pending.length}</h2>
        {pending.length === 0 && <p className="mt-2 text-ink-muted">Новых отправок нет.</p>}
        <div className="mt-3 space-y-4">{pending.map((p) => <Review key={p.id} item={p} />)}</div>
      </section>
      <section>
        <h2 className="text-xl font-extrabold">Пора обновить статистику (больше 30 дней) · {stale.length}</h2>
        <ul className="mt-2 space-y-2">
          {stale.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 text-sm">
              <b>@{c.handle}</b> <span className="text-ink-faint">проверено {c.data_checked_at}</span> <ContactActions contact={c.contact} />
            </li>
          ))}
          {stale.length === 0 && <li className="text-ink-muted">Все свежие.</li>}
        </ul>
      </section>
    </div>
  );
}
