import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { db } from "@/lib/supabase.server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = ["", "/bloggers", "/request", "/creator/join", "/terms"].map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.6 }));
  try {
    const { data } = await db().from("creators").select("handle").eq("active", true).eq("verified", true).eq("consent", true).eq("is_test", false).limit(1000);
    for (const c of (data ?? []) as { handle: string }[]) pages.push({ url: `${base}/b/${c.handle}`, changeFrequency: "weekly", priority: 0.5 });
  } catch {}
  return pages;
}
