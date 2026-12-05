import { json, readJson, serverError } from "@/lib/api";
import { addCrmNote } from "@/lib/adminData";
import { isAdmin } from "@/lib/auth";
import { crmNoteSchema } from "@/lib/creatorValidation";

export async function POST(req: Request) {
  if (!(await isAdmin())) return json({ error: "auth" }, 401);
  let body: unknown;
  try {
    body = await readJson(req, 6_000);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const parsed = crmNoteSchema.safeParse(body);
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Проверьте заметку" }, 400);
  try {
    await addCrmNote(parsed.data.request_id, parsed.data.author, parsed.data.body);
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "POST /api/admin/note");
  }
}
