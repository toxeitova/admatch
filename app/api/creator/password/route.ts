import { json, readJson, serverError } from "@/lib/api";
import { hashPassword, setCreatorSession, verifyPassword } from "@/lib/auth";
import { getPasswordHash, setPasswordHash } from "@/lib/creatorData";
import { getCreatorId } from "@/lib/creatorSession";
import { buildPasswordChangeSchema } from "@/lib/creatorValidation";
import { recordFailure, tooManyFailures } from "@/lib/throttle";
import { getServerCopy } from "@/lib/locale.server";

export async function POST(req: Request) {
  const e = (await getServerCopy()).creator.errors;
  const creatorId = await getCreatorId();
  if (!creatorId) return json({ error: "auth" }, 401);
  let body: unknown;
  try {
    body = await readJson(req);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = buildPasswordChangeSchema(e).safeParse(body);
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "validation" }, 400);
  try {
    if (await tooManyFailures(`pwchange:${creatorId}`, 5, 15)) return json({ error: e.tooManyAttempts15 }, 429);
    const hash = await getPasswordHash(creatorId);
    if (!hash || !verifyPassword(parsed.data.current, hash)) {
      await recordFailure(`pwchange:${creatorId}`);
      return json({ error: e.wrongPassword }, 401);
    }
    const next = hashPassword(parsed.data.next);
    await setPasswordHash(creatorId, next);
    await setCreatorSession(creatorId, next); // остальные устройства выйдут из кабинета
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/creator/password");
  }
}
