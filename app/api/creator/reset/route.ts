import { json, readJson, serverError } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { consumePasswordReset, setPasswordHash } from "@/lib/creatorData";
import { resetSchema } from "@/lib/creatorValidation";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await readJson(req, 2_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues.find((i) => i.path[0] === "password")?.message;
    return json({ error: msg ?? "Ссылка неверная. Запросите новую." }, 400);
  }
  try {
    const creatorId = await consumePasswordReset(parsed.data.token);
    if (!creatorId) return json({ error: "Ссылка устарела или уже использована. Запросите новую." }, 400);
    // Новый хеш меняет версию пароля в cookie, поэтому старые входы перестают работать.
    await setPasswordHash(creatorId, hashPassword(parsed.data.password));
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/creator/reset");
  }
}
