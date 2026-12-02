import { json, readJson, serverError } from "@/lib/api";
import { setContactStatus } from "@/lib/adminData";
import { isAdmin } from "@/lib/auth";
import { contactStatusSchema } from "@/lib/creatorValidation";

export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  let body: unknown;
  try {
    body = await readJson(req, 2_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = contactStatusSchema.safeParse(body);
  if (!parsed.success) return json({ error: "validation" }, 400);
  try {
    const ok = await setContactStatus(parsed.data.id, parsed.data.status, parsed.data.dealAmount, parsed.data.rating, parsed.data.review);
    if (!ok) return json({ error: "Заявка не найдена" }, 404);
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/admin/request-status");
  }
}
