import { json, readJson, serverError } from "@/lib/api";
import { saveBusinessReview } from "@/lib/adminData";
import { readReviewToken } from "@/lib/auth";
import { businessReviewSchema } from "@/lib/creatorValidation";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { sendTelegram } from "@/lib/telegram";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await readJson(req, 2_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = businessReviewSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Поставьте оценку от 1 до 5" }, 400);
  if (!rateLimit(`review:${clientIp(req.headers)}`, 10, 60 * 60 * 1000)) return json({ error: "Слишком много попыток" }, 429);
  const id = readReviewToken(parsed.data.token);
  if (!id) return json({ error: "Ссылка устарела. Попросите у команды новую." }, 400);
  try {
    const ok = await saveBusinessReview(id, parsed.data.rating, parsed.data.review);
    if (!ok) return json({ error: "Отзыв уже оставлен. Спасибо!" }, 409);
    await sendTelegram(`⭐ Новый отзыв: ${"★".repeat(parsed.data.rating)}${parsed.data.review ? `\n«${parsed.data.review}»` : ""}`);
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/review");
  }
}
