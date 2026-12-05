import { json, readJson, serverError } from "@/lib/api";
import { updateBusiness } from "@/lib/adminData";
import { isAdmin } from "@/lib/auth";
import { businessUpdateSchema } from "@/lib/creatorValidation";

export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  let body: unknown;
  try {
    body = await readJson(req, 4_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = businessUpdateSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Проверьте поля" }, 400);
  const d = parsed.data;
  try {
    const ok = await updateBusiness(d.id, { business_name: d.business_name, crm_owner: d.crm_owner, follow_up_at: d.follow_up_at, archived: d.archived });
    if (!ok) return json({ error: "Не найдено" }, 404);
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/admin/business");
  }
}
