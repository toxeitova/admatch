// Ежедневные задачи: сводка команде, копия базы по понедельникам, напоминания блогерам.
import "server-only";
import { gzipSync } from "node:zlib";
import { emailConfigured, sendEmail } from "./email";
import { siteUrl } from "./env";
import { db } from "./supabase.server";
import { sendTelegram, sendTelegramDocument } from "./telegram";

const DAY = 86_400_000;
const almatyToday = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);

export async function dailyDigest(): Promise<string> {
  const since = new Date(Date.now() - DAY).toISOString();
  const today = almatyToday();
  const [forms, newReq, open, follow, pending, deals] = await Promise.all([
    db().from("requests").select("id", { head: true, count: "exact" }).gte("created_at", since),
    db().from("contact_requests").select("id,created_at", { count: "exact" }).eq("status", "new"),
    db().from("contact_requests").select("id", { head: true, count: "exact" }).in("status", ["new", "checking", "available"]),
    db().from("requests").select("id", { head: true, count: "exact" }).lte("follow_up_at", today).eq("archived", false),
    db().from("creator_stats_submissions").select("id", { head: true, count: "exact" }).eq("status", "pending"),
    db().from("contact_requests").select("id", { head: true, count: "exact" }).eq("status", "deal").gte("updated_at", since),
  ]);
  const late = ((newReq.data ?? []) as { created_at: string }[]).filter((r) => Date.now() - Date.parse(r.created_at) > DAY).length;
  const lines = [
    "☀️ AdMatch: сводка на сегодня",
    `Новых бизнесов за сутки: ${forms.count ?? 0}`,
    `Заявок без ответа: ${newReq.count ?? 0}${late ? ` (из них больше суток: ${late} ❗)` : ""}`,
    `В работе всего: ${open.count ?? 0}`,
    follow.error ? null : `Позвонить сегодня: ${follow.count ?? 0}`,
    `Статистика на проверку: ${pending.count ?? 0}`,
    `Новых сделок за сутки: ${deals.count ?? 0}`,
    `${siteUrl()}/admin`,
  ].filter(Boolean);
  const text = lines.join("\n");
  await sendTelegram(text);
  return text;
}

const BACKUP_TABLES: [string, string][] = [
  ["creators", "*"],
  ["creator_accounts", "id,creator_id,email,created_at,last_login_at"], // без хешей паролей
  ["creator_stats_submissions", "*"],
  ["creator_availability", "*"],
  ["requests", "*"],
  ["matches", "*"],
  ["contact_requests", "*"],
  ["manual_requests", "*"],
  ["crm_notes", "*"],
];

export async function weeklyBackup(): Promise<string> {
  const dump: Record<string, unknown[]> = {};
  for (const [t, cols] of BACKUP_TABLES) {
    const all: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db().from(t).select(cols).range(from, from + 999);
      if (error) break;
      all.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    dump[t] = all;
  }
  const body = gzipSync(Buffer.from(JSON.stringify({ created_at: new Date().toISOString(), tables: dump })));
  const counts = Object.entries(dump).map(([k, v]) => `${k}: ${v.length}`).join(", ");
  const ok = await sendTelegramDocument(`admatch-backup-${almatyToday()}.json.gz`, body, `🗄 Копия базы AdMatch (без скриншотов и паролей)\n${counts}`);
  return ok ? `backup sent (${counts})` : "backup not sent (telegram not configured)";
}

/** Блогерам, чья статистика старше 30 дней, раз в 14 дней пишем на почту. */
export async function statsReminders(): Promise<string> {
  if (!emailConfigured()) return "reminders skipped (email not configured)";
  const border = new Date(Date.now() - 30 * DAY).toISOString().slice(0, 10);
  const { data } = await db()
    .from("creators")
    .select("id,handle,creator_accounts(email)")
    .eq("data_source", "creator_cabinet_screenshots")
    .lt("data_checked_at", border)
    .limit(200);
  let sent = 0;
  for (const c of (data ?? []) as { id: string; handle: string; creator_accounts: { email: string }[] | { email: string } | null }[]) {
    const acc = Array.isArray(c.creator_accounts) ? c.creator_accounts[0] : c.creator_accounts;
    if (!acc?.email) continue;
    const key = `stats_reminder:${c.id}`;
    const recent = await db().from("events").select("id", { head: true, count: "exact" }).eq("name", "stats_reminder").eq("props->>k", key).gte("ts", new Date(Date.now() - 14 * DAY).toISOString());
    if ((recent.count ?? 0) > 0) continue;
    const link = `${siteUrl()}/creator`;
    const ok = await sendEmail(
      acc.email,
      "Обновите статистику в AdMatch",
      `<p>Здравствуйте, @${c.handle}!</p><p>Ваша статистика в AdMatch старше 30 дней. Бизнесы чаще выбирают блогеров со свежими цифрами. Обновите её за 2 минуты: <a href="${link}">${link}</a></p>`,
      `Здравствуйте, @${c.handle}! Ваша статистика в AdMatch старше 30 дней. Обновите её: ${link}`,
    );
    if (ok) {
      sent++;
      await db().from("events").insert({ name: "stats_reminder", props: { k: key } });
    }
  }
  return `reminders sent: ${sent}`;
}
