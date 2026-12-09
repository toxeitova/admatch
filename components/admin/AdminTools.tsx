"use client";

import { useMemo, useState } from "react";
import type { AdminBusinessRequest } from "@/lib/adminData";
import { CopyButton } from "./AdminParts";

const SITE = typeof window !== "undefined" ? window.location.origin : "https://www.admatch.me";

// Каналы из плана A13: CH-01 личные сообщения, CH-02 блогеры, CH-03 сообщества.
const CHANNELS = [
  { id: "ch01", label: "CH-01 · Личные сообщения бизнесам", medium: "dm" },
  { id: "ch02", label: "CH-02 · Блогеры делятся ссылкой", medium: "blogger" },
  { id: "ch03", label: "CH-03 · Чаты и сообщества", medium: "community" },
];
const CH_NAME: Record<string, string> = Object.fromEntries(CHANNELS.map((c) => [c.id, c.label]));

export function Channels({ requests }: { requests: AdminBusinessRequest[] }) {
  const rows = useMemo(() => {
    const m = new Map<string, { forms: number; sent: number; deals: number; sum: number }>();
    for (const r of requests) {
      const k = (r.utm_source || "").toLowerCase() || "без метки";
      const x = m.get(k) ?? { forms: 0, sent: 0, deals: 0, sum: 0 };
      x.forms++;
      if (r.contacts.length) x.sent++;
      const d = r.contacts.filter((c) => c.status === "deal");
      if (d.length) x.deals++;
      x.sum += d.reduce((a, c) => a + (c.deal_amount ?? 0), 0);
      m.set(k, x);
    }
    return [...m.entries()].sort((a, b) => b[1].forms - a[1].forms);
  }, [requests]);

  const [ch, setCh] = useState(CHANNELS[0].id);
  const [campaign, setCampaign] = useState("pilot");
  const [page, setPage] = useState("/");
  const medium = CHANNELS.find((c) => c.id === ch)?.medium ?? "other";
  const link = `${SITE}${page}?utm_source=${ch}&utm_medium=${medium}&utm_campaign=${encodeURIComponent(campaign.trim().toLowerCase().replace(/\s+/g, "-") || "pilot")}`;

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <h2 className="text-lg font-extrabold">Ссылка с меткой канала</h2>
        <p className="mt-1 text-sm text-ink-muted">Отправляйте бизнесам только такую ссылку. Тогда видно, какой канал приводит заявки и сделки.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-sm"><span className="mb-1 block font-semibold">Канал</span>
            <select className="input py-2" value={ch} onChange={(e) => setCh(e.target.value)}>{CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          </label>
          <label className="text-sm"><span className="mb-1 block font-semibold">Кампания</span>
            <input className="input py-2" value={campaign} maxLength={40} onChange={(e) => setCampaign(e.target.value)} placeholder="pilot, dec-cafes…" />
          </label>
          <label className="text-sm"><span className="mb-1 block font-semibold">Страница</span>
            <select className="input py-2" value={page} onChange={(e) => setPage(e.target.value)}>
              <option value="/">Главная</option>
              <option value="/request">Сразу форма бизнеса</option>
              <option value="/creator/register">Регистрация блогера</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[#F5F2EE] p-3">
          <code className="min-w-0 flex-1 break-all text-xs">{link}</code>
          <CopyButton text={link} label="Скопировать ссылку" />
        </div>
      </section>

      <section className="card overflow-x-auto p-5">
        <h2 className="text-lg font-extrabold">Что приносит каждый канал</h2>
        <p className="mt-1 text-sm text-ink-muted">По последним {requests.length} формам бизнеса. «Без метки» значит человек пришёл не по ссылке с меткой.</p>
        <table className="mt-3 w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-muted">
              <th className="py-2 pr-3 font-semibold">Канал</th>
              <th className="py-2 pr-3 text-right font-semibold">Формы</th>
              <th className="py-2 pr-3 text-right font-semibold">Отправили заявку</th>
              <th className="py-2 pr-3 text-right font-semibold">Сделки</th>
              <th className="py-2 text-right font-semibold">Сумма сделок</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, x]) => (
              <tr key={k} className="border-b border-line/60">
                <td className="py-2 pr-3 font-semibold">{CH_NAME[k] ?? k}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{x.forms}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{x.sent} <span className="text-ink-faint">({Math.round((x.sent / x.forms) * 100)}%)</span></td>
                <td className="py-2 pr-3 text-right tabular-nums">{x.deals}</td>
                <td className="py-2 text-right tabular-nums">{x.sum.toLocaleString("ru-RU")} ₸</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="py-4 text-ink-faint">Форм пока нет.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export function Templates({ r, me }: { r: AdminBusinessRequest; me: string }) {
  const biz = r.business_name || "здравствуйте";
  const who = me || "команда AdMatch";
  const blogger = r.contacts.at(-1)?.creator_handle;
  const review = r.contacts.find((c) => c.review_url)?.review_url;
  const list = [
    { title: "Бизнесу: первый ответ", text: `Здравствуйте! Это ${who} из AdMatch. Видим вашу заявку${r.product ? ` («${r.product}»)` : ""}. Уже пишем блогеру${blogger ? ` @${blogger}` : ""} и вернёмся с ответом в течение 24 часов.` },
    { title: "Бизнесу: заявку не отправил", text: `Здравствуйте! Это ${who} из AdMatch. Вы смотрели подборку блогеров. Помочь выбрать? Скажите бюджет и что хотите прорекламировать, пришлём 2–3 варианта.` },
    blogger ? { title: `Блогеру @${blogger}: есть заказ`, text: `Привет! Это ${who} из AdMatch. Есть заказ: ${r.product}${r.budget_max ? `, бюджет до ${r.budget_max.toLocaleString("ru-RU")} ₸` : ""}. Свободны в ближайшие 2 недели? Можно ответить одной кнопкой в кабинете: admatch.me/creator` } : null,
    blogger ? { title: "Бизнесу: знакомим с блогером", text: `Блогер @${blogger} готов. Передаю контакт, дальше договариваетесь напрямую. Если будут вопросы, пишите сюда.` } : null,
    review ? { title: "Бизнесу: попросить отзыв", text: `${biz === "здравствуйте" ? "Здравствуйте" : biz}! Как прошла реклама у @${blogger ?? "блогера"}? Оцените, пожалуйста, это 30 секунд: ${review}` } : null,
  ].filter(Boolean) as { title: string; text: string }[];
  return (
    <section className="mt-5">
      <h3 className="font-extrabold">Готовые сообщения</h3>
      <ul className="mt-2 space-y-2">
        {list.map((t) => (
          <li key={t.title} className="rounded-xl bg-white p-3 text-sm shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <b>{t.title}</b>
              <CopyButton text={t.text} />
            </div>
            <p className="mt-1 text-ink-muted">{t.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
