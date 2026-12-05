// Заявки бизнеса для админки. Только сервер, service_role.
import "server-only";
import { isMissingColumn } from "./creatorData";
import { db } from "./supabase.server";

export const CONTACT_STATUSES = ["new", "checking", "available", "unavailable", "intro_sent", "deal", "no_deal"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface AdminContactRequest {
  id: string;
  status: ContactStatus;
  deal_amount: number | null;
  rating: number | null;
  review: string | null;
  created_at: string;
  creator_handle: string | null;
}

export interface AdminBusinessRequest {
  id: string;
  created_at: string;
  product: string;
  niches: string[];
  budget_min: number | null;
  budget_max: number | null;
  contact: string | null;
  business_name: string | null;
  crm_owner: string | null;
  follow_up_at: string | null;
  archived: boolean;
  contacts: AdminContactRequest[];
}

type Row = Omit<AdminBusinessRequest, "contacts" | "business_name" | "crm_owner" | "follow_up_at" | "archived"> & Partial<Pick<AdminBusinessRequest, "business_name" | "crm_owner" | "follow_up_at" | "archived">> & {
  contact_requests: { id: string; status: ContactStatus; deal_amount: number | null; rating: number | null; review: string | null; created_at: string; creators: { handle: string } | null }[] | null;
};

/** Последние формы бизнеса и отправленные из них заявки блогерам. */
export async function recentBusinessRequests(limit = 300): Promise<AdminBusinessRequest[]> {
  const base = "id,created_at,product,niches,budget_min,budget_max,contact";
  const q = (crm: string, cols: string) =>
    db().from("requests").select(`${base}${crm},contact_requests(${cols})`).order("created_at", { ascending: false }).limit(limit);
  let { data, error } = await q(",business_name,crm_owner,follow_up_at,archived", "id,status,deal_amount,rating,review,created_at,creators(handle)");
  if (error && isMissingColumn(error)) ({ data, error } = await q("", "id,status,deal_amount,rating,review,created_at,creators(handle)"));
  if (error && isMissingColumn(error)) ({ data, error } = await q("", "id,status,deal_amount,created_at,creators(handle)"));
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(({ contact_requests, ...r }) => ({
    ...r,
    business_name: r.business_name ?? null,
    crm_owner: r.crm_owner ?? null,
    follow_up_at: r.follow_up_at ?? null,
    archived: !!r.archived,
    niches: r.niches ?? [],
    contacts: (contact_requests ?? [])
      .map((c) => ({ id: c.id, status: c.status, deal_amount: c.deal_amount, rating: c.rating ?? null, review: c.review ?? null, created_at: c.created_at, creator_handle: c.creators?.handle ?? null }))
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));
}

export async function setContactStatus(
  id: string,
  status: ContactStatus,
  dealAmount: number | null,
  rating: number | null = null,
  review = "",
): Promise<boolean> {
  const isDeal = status === "deal";
  const upd = (row: Record<string, unknown>) => db().from("contact_requests").update(row).eq("id", id).select("id");
  let { data, error } = await upd({ status, deal_amount: isDeal ? dealAmount : null, rating: isDeal ? rating : null, review: isDeal && review ? review : null });
  if (error && isMissingColumn(error)) ({ data, error } = await upd({ status, deal_amount: isDeal ? dealAmount : null }));
  if (error) throw error;
  return (data ?? []).length > 0;
}

export interface CreatorTrust {
  replies24h: boolean;
  proof: boolean;
  rating: { avg: number; count: number; last: string | null } | null;
}

/** Отметки доверия для карточек: 24 часа, скриншот, отзывы после сделок. */
export async function trustFor(creatorIds: string[]): Promise<Map<string, CreatorTrust>> {
  const out = new Map<string, CreatorTrust>();
  if (!creatorIds.length) return out;
  const [cr, rv] = await Promise.all([
    db().from("creators").select("id,replies_24h,show_proof").in("id", creatorIds),
    db().from("contact_requests").select("creator_id,rating,review,updated_at").in("creator_id", creatorIds).eq("status", "deal").not("rating", "is", null).order("updated_at", { ascending: false }),
  ]);
  if (cr.error) throw cr.error;
  if (rv.error) throw rv.error;
  for (const c of (cr.data ?? []) as { id: string; replies_24h: boolean; show_proof: boolean }[]) {
    out.set(c.id, { replies24h: !!c.replies_24h, proof: !!c.show_proof, rating: null });
  }
  const byCreator = new Map<string, { rating: number; review: string | null }[]>();
  for (const r of (rv.data ?? []) as { creator_id: string; rating: number; review: string | null }[]) {
    byCreator.set(r.creator_id, [...(byCreator.get(r.creator_id) ?? []), r]);
  }
  for (const [id, list] of byCreator) {
    const t = out.get(id);
    if (!t) continue;
    const avg = Math.round((list.reduce((a, x) => a + x.rating, 0) / list.length) * 10) / 10;
    t.rating = { avg, count: list.length, last: list.find((x) => x.review)?.review ?? null };
  }
  return out;
}

// ─── CRM: карточка бизнеса, заметки, блогеры ─────────────────────────
export interface CrmNote { id: string; request_id: string; author: string | null; body: string; created_at: string }

export async function crmNotes(): Promise<CrmNote[]> {
  const { data, error } = await db().from("crm_notes").select("id,request_id,author,body,created_at").order("created_at", { ascending: false }).limit(1000);
  if (error) return []; // таблицы ещё нет (0005 не запущен)
  return (data ?? []) as CrmNote[];
}

export async function addCrmNote(requestId: string, author: string, body: string): Promise<void> {
  const { error } = await db().from("crm_notes").insert({ request_id: requestId, author: author || null, body });
  if (error) throw error;
}

export async function updateBusiness(
  id: string,
  p: { business_name?: string | null; crm_owner?: string | null; follow_up_at?: string | null; archived?: boolean },
): Promise<boolean> {
  const { data, error } = await db().from("requests").update(p).eq("id", id).select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

export interface AdminCreator {
  id: string;
  handle: string;
  display_name: string | null;
  niches: string[];
  followers: number | null;
  contact: string | null;
  status: string | null;
  verified: boolean | null;
  active: boolean | null;
  is_test: boolean | null;
  data_checked_at: string | null;
  data_source: string | null;
}

export async function allCreators(): Promise<AdminCreator[]> {
  const { data, error } = await db()
    .from("creators")
    .select("id,handle,display_name,niches,followers,contact,status,verified,active,is_test,data_checked_at,data_source")
    .order("is_test")
    .order("handle")
    .limit(1000);
  if (error) throw error;
  return ((data ?? []) as AdminCreator[]).map((c) => ({ ...c, niches: c.niches ?? [] }));
}

export async function setCreatorActive(id: string, active: boolean): Promise<boolean> {
  const { data, error } = await db().from("creators").update({ active }).eq("id", id).select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}
