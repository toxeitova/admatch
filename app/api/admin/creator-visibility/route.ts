import { json, readJson, serverError } from "@/lib/api";
import { setCreatorActive } from "@/lib/adminData";
import { isAdmin } from "@/lib/auth";
import { creatorVisibilitySchema } from "@/lib/creatorValidation";

export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  let body: unknown;
  try {
    body = await readJson(req, 4_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = creatorVisibilitySchema.safeParse(body);
  if (!parsed.success) return json({ error: "Проверьте поля" }, 400);
  const d = parsed.data;
  try {
    const ok = await setCreatorActive(d.id, d.active);
    if (!ok) return json({ error: "Не найдено" }, 404);
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/admin/creator-visibility");
  }
}
