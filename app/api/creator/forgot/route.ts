import { json, readJson, serverError } from "@/lib/api";
import { createPasswordReset, findAccountByEmail } from "@/lib/creatorData";
import { forgotSchema } from "@/lib/creatorValidation";
import { emailConfigured, sendEmail } from "@/lib/email";
import { clientIp } from "@/lib/rateLimit";
import { recordFailure, tooManyFailures } from "@/lib/throttle";
import { getServerCopy } from "@/lib/locale.server";

// Всегда отвечаем одинаково, чтобы нельзя было узнать, есть ли такой email.
const OK = { ok: true };

function siteUrl(req: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const u = new URL(req.url);
  return `${u.protocol}//${u.host}`;
}

export async function POST(req: Request) {
  const e = (await getServerCopy()).creator.errors;
  let body: unknown;
  try {
    body = await readJson(req, 2_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) return json({ error: e.email }, 400);
  if (!emailConfigured()) {
    return json({ error: e.forgotUnavailable }, 503);
  }
  const ip = clientIp(req.headers);
  const keys = [`reset-email:${parsed.data.email}`, `reset-ip:${ip}`];
  try {
    if ((await tooManyFailures(keys[0], 3, 60)) || (await tooManyFailures(keys[1], 10, 60))) {
      return json({ error: e.tooManyRequestsHour }, 429);
    }
    await Promise.all(keys.map(recordFailure)); // считаем каждый запрос
    const acc = await findAccountByEmail(parsed.data.email);
    if (!acc) return json(OK);
    const token = await createPasswordReset(acc.creator_id);
    const link = `${siteUrl(req)}/creator/reset?token=${token}`;
    await sendEmail(
      parsed.data.email,
      "Сброс пароля AdMatch",
      `<p>Здравствуйте!</p><p>Чтобы задать новый пароль для кабинета блогера AdMatch, откройте ссылку:</p><p><a href="${link}">${link}</a></p><p>Ссылка работает 1 час. Если вы не просили сброс, просто проигнорируйте это письмо.</p>`,
      `Чтобы задать новый пароль для кабинета блогера AdMatch, откройте ссылку: ${link}\nСсылка работает 1 час. Если вы не просили сброс, проигнорируйте письмо.`,
    );
    return json(OK);
  } catch (e) {
    return serverError(e, "POST /api/creator/forgot");
  }
}
