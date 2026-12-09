"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/components/creator/ui";
import { PRICE_KEYS, PRICE_LABELS } from "@/lib/creatorValidation";
import type { PendingItem } from "@/lib/creatorData";
import type { AdminBusinessRequest, ContactStatus } from "@/lib/adminData";
import { formatThousands } from "@/lib/format";

export const n = (v: number | null | undefined) => (v == null ? "—" : formatThousands(v));
export const STATUS: Record<string, string> = { draft: "заполняет", pending: "на проверке", approved: "в подборке", rejected: "отклонён" };

export function ResetPassword({ creatorId, handle }: { creatorId: string; handle: string }) {
  const [temp, setTemp] = useState("");
  async function reset() {
    if (!confirm(`Выдать @${handle} новый временный пароль? Старый перестанет работать.`)) return;
    const r = await postJson("/api/admin/reset-password", { creatorId });
    if (r.ok) setTemp(String(r.data.password));
  }
  if (temp) return <span className="font-mono text-xs">Новый пароль: <b>{temp}</b></span>;
  return <button onClick={reset} className="text-xs font-semibold text-accent-ink underline">Сбросить пароль</button>;
}

export function Review({ item }: { item: PendingItem }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const c = item.creator;
  async function decide(decision: "approve" | "reject") {
    setBusy(true);
    const r = await postJson("/api/admin/review", { submissionId: item.id, decision, note });
    setBusy(false);
    if (r.ok) router.refresh();
    else alert(String(r.data.error ?? "Ошибка"));
  }
  const row = (label: string, now: string, before?: string) => (
    <tr className="border-b border-line/60">
      <td className="py-1.5 text-ink-muted">{label}</td>
      <td className="font-semibold">{now}</td>
      <td className="text-ink-faint">{before ?? ""}</td>
    </tr>
  );
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-extrabold">
          <a href={`https://instagram.com/${c.handle}`} target="_blank" rel="noopener noreferrer" className="underline">@{c.handle}</a> · {c.display_name}
        </h3>
        <span className="text-sm text-ink-faint">{new Date(item.created_at).toLocaleString("ru-RU", { timeZone: "Asia/Almaty" })} · {c.contact}</span>
      </div>
      <p className="mt-1 text-sm text-ink-muted">Ниши: {c.niches.join(", ")}</p>
      <div className="mt-3 grid gap-5 lg:grid-cols-2">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-ink-faint"><th /><th>Новое</th><th>Было</th></tr></thead>
          <tbody>
            {row("Подписчики", n(item.followers), n(c.followers))}
            {row("Алматы, %", n(item.almaty_share_pct), n(c.almaty_share_pct))}
            {row("Просмотры Reels", n(item.avg_reels_views), n(c.avg_reels_views))}
            {row("Охват сторис", n(item.stories_reach), n(c.stories_reach))}
            {row("ER, %", item.er_pct?.toString() ?? "—", c.er_pct?.toString() ?? "—")}
            {row("Возраст", `${item.audience_age_from ?? "?"}–${item.audience_age_to ?? "?"}`)}
            {row("Пол", item.audience_gender ?? "—")}
            {PRICE_KEYS.filter((k) => c[k]).map((k) => row(PRICE_LABELS[k], `${n(c[k])} ₸`))}
          </tbody>
        </table>
        <div className="flex flex-wrap gap-2">
          {item.screenshotIds.map((id) => (
            <a key={id} href={`/api/admin/screenshot/${id}`} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element -- скриншоты с нашего API */}
              <img src={`/api/admin/screenshot/${id}`} alt="Скриншот статистики" className="h-48 rounded-lg border border-line" />
            </a>
          ))}
        </div>
      </div>
      <input className="input mt-4" placeholder="Комментарий блогеру (если отклоняете — что исправить)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="mt-3 flex gap-3">
        <button disabled={busy} onClick={() => decide("approve")} className="btn bg-[#1E6B47] text-white hover:bg-[#17583A]">Подтвердить</button>
        <button disabled={busy} onClick={() => decide("reject")} className="btn-secondary">Отклонить</button>
      </div>
    </article>
  );
}

export const CONTACT_LABEL: Record<ContactStatus, string> = {
  new: "Новая",
  checking: "Пишем блогеру",
  available: "Блогер свободен",
  unavailable: "Блогер занят",
  intro_sent: "Познакомили",
  deal: "Сделка",
  no_deal: "Без сделки",
};
export const fmtDate = (iso: string) => new Date(iso).toLocaleString("ru-RU", { timeZone: "Asia/Almaty", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export function ContactRow({ c }: { c: AdminBusinessRequest["contacts"][number] }) {
  const router = useRouter();
  const [status, setStatus] = useState<ContactStatus>(c.status);
  const [amount, setAmount] = useState(c.deal_amount?.toString() ?? "");
  const [rating, setRating] = useState(c.rating?.toString() ?? "");
  const [review, setReview] = useState(c.review ?? "");
  const [msg, setMsg] = useState("");
  async function save(next: ContactStatus, sum = amount) {
    setStatus(next);
    setMsg("Сохраняем…");
    const deal = next === "deal" && sum.trim() ? Number(sum.replace(/\D/g, "")) : null;
    const r = await postJson("/api/admin/request-status", { id: c.id, status: next, dealAmount: deal, rating: next === "deal" && rating ? Number(rating) : null, review: next === "deal" ? review : "" });
    setMsg(r.ok ? "Сохранено" : String(r.data.error ?? "Ошибка"));
    if (r.ok) router.refresh();
  }
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-lg border border-line/70 px-3 py-2 text-sm">
      <span className="font-semibold">{c.creator_handle ? `@${c.creator_handle}` : "блогер удалён"}</span>
      <span className="text-ink-faint">{fmtDate(c.created_at)}</span>
      <select className="input w-auto py-1" value={status} onChange={(e) => save(e.target.value as ContactStatus)} aria-label="Статус заявки">
        {(Object.keys(CONTACT_LABEL) as ContactStatus[]).map((k) => <option key={k} value={k}>{CONTACT_LABEL[k]}</option>)}
      </select>
      {status === "deal" && (
        <span className="inline-flex flex-wrap items-center gap-2">
          <input className="input w-32 py-1" inputMode="numeric" placeholder="Сумма, ₸" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select className="input w-auto py-1" value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Оценка бизнеса">
            <option value="">Оценка бизнеса</option>
            {[5, 4, 3, 2, 1].map((x) => <option key={x} value={x}>{"★".repeat(x)}</option>)}
          </select>
          <input className="input w-64 py-1" maxLength={300} placeholder="Отзыв бизнеса (его словами)" value={review} onChange={(e) => setReview(e.target.value)} />
          <button className="btn-secondary btn-sm" onClick={() => save("deal")}>Сохранить</button>
        </span>
      )}
      {c.review_url && (
        <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
          отзыв бизнеса по ссылке: <CopyButton text={c.review_url} label="Скопировать ссылку" />
        </span>
      )}
      {c.creator_handle && <a href={`/b/${c.creator_handle}`} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-accent-ink underline">страница блогера</a>}
      {msg && <span className="text-xs text-ink-muted">{msg}</span>}
    </li>
  );
}

export function CopyButton({ text, label = "Копировать" }: { text: string; label?: string }) {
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
      {done ? "Скопировано" : label}
    </button>
  );
}

