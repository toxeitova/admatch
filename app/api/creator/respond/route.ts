import { json, readJson, serverError } from "@/lib/api";
import { creatorRespond } from "@/lib/adminData";
import { getCreatorId } from "@/lib/creatorSession";
import { creatorRespondSchema } from "@/lib/creatorValidation";
import { sendTelegram } from "@/lib/telegram";
import { getServerCopy } from "@/lib/locale.server";

export async function POST(req: Request) {
  const e = (await getServerCopy()).creator.errors;
  const creatorId = await getCreatorId();
  if (!creatorId) return json({ error: "auth" }, 401);
  let body: unknown;
  try {
    body = await readJson(req, 1_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = creatorRespondSchema.safeParse(body);
  if (!parsed.success) return json({ error: "bad_request" }, 400);
  try {
    const row = await creatorRespond(creatorId, parsed.data.id, parsed.data.available);
    if (!row) return json({ error: e.requestTaken }, 409);
    const biz = row.requests?.business_name || row.requests?.product || "бизнес";
    await sendTelegram(`${parsed.data.available ? "✅" : "⛔"} @${row.creators?.handle} ${parsed.data.available ? "свободен" : "занят"} для заявки: ${biz}`);
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/creator/respond");
  }
}
