// Заявки бизнеса для админки. Только сервер, service_role.
import "server-only";
import { db } from "./supabase.server";

export const CONTACT_STATUSES = ["new", "checking", "available", "unavailable", "intro_sent", "deal", "no_deal"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface AdminContactRequest {
  id: string;
  status: ContactStatus;
  deal_amount: number | null;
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
  contacts: AdminContactRequest[];
}

type Row = Omit<AdminBusinessRequest, "contacts"> & {
  contact_requests: { id: string; status: ContactStatus; deal_amount: number | null; created_at: string; creators: { handle: string } | null }[] | null;
};

/** Последние формы бизнеса и отправленные из них заявки блогерам. */
export async function recentBusinessRequests(limit = 100): Promise<AdminBusinessRequest[]> {
  const { data, error } = await db()
    .from("requests")
    .select("id,created_at,product,niches,budget_min,budget_max,contact,contact_requests(id,status,deal_amount,created_at,creators(handle))")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(({ contact_requests, ...r }) => ({
    ...r,
    niches: r.niches ?? [],
    contacts: (contact_requests ?? [])
      .map((c) => ({ id: c.id, status: c.status, deal_amount: c.deal_amount, created_at: c.created_at, creator_handle: c.creators?.handle ?? null }))
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));
}

export async function setContactStatus(id: string, status: ContactStatus, dealAmount: number | null): Promise<boolean> {
  const { data, error } = await db()
    .from("contact_requests")
    .update({ status, deal_amount: status === "deal" ? dealAmount : null })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}
