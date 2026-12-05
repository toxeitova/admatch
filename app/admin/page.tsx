import type { Metadata } from "next";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { allCreators, crmNotes, recentBusinessRequests } from "@/lib/adminData";
import { db } from "@/lib/supabase.server";
import { isAdmin } from "@/lib/auth";
import { cabinetCreators, pendingSubmissions, staleCreators } from "@/lib/creatorData";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Админка — AdMatch", robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <main className="container-page py-16">
        <AdminLogin />
      </main>
    );
  }
  const [pending, stale, creators, requests, notes, all, crm] = await Promise.all([
    pendingSubmissions(),
    staleCreators(),
    cabinetCreators(),
    recentBusinessRequests(),
    crmNotes(),
    allCreators(),
    db().from("crm_notes").select("id", { head: true, count: "exact" }),
  ]);
  return (
    <main className="container-page max-w-6xl py-6 sm:py-10">
      <AdminPanel pending={pending} stale={stale} creators={creators} requests={requests} notes={notes} allCreators={all} crmReady={!crm.error} />
    </main>
  );
}
