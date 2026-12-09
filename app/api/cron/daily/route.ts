import { json } from "@/lib/api";
import { dailyDigest, statsReminders, weeklyBackup } from "@/lib/cron";

export const maxDuration = 60;

// Vercel Cron вызывает этот адрес раз в день с заголовком Authorization: Bearer $CRON_SECRET.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return json({ error: "CRON_SECRET is not set" }, 503);
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "auth" }, 401);
  const out: Record<string, string> = {};
  const run = async (k: string, f: () => Promise<string>) => {
    try {
      out[k] = await f();
    } catch (e) {
      out[k] = `error: ${String(e).slice(0, 200)}`;
    }
  };
  await run("digest", dailyDigest);
  if (new Date(Date.now() + 5 * 3600_000).getUTCDay() === 1) await run("backup", weeklyBackup); // понедельник по Алматы
  await run("reminders", statsReminders);
  return json({ ok: true, ...out });
}
