import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Catalog } from "@/components/Catalog";
import { getCatalog } from "@/lib/data";
import { getServerCopy } from "@/lib/i18n.server";

// Язык берётся из cookie, поэтому страница рендерится на каждый запрос.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { copy } = await getServerCopy();
  return { title: copy.catalog.metaTitle, description: copy.catalog.subtitle };
}

export default async function BloggersPage() {
  const { copy } = await getServerCopy();
  const creators = await getCatalog().catch(() => []);
  return (
    <>
      <Header />
      <main className="container-page flex-1 py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.catalog.title}</h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-muted">{copy.catalog.subtitle}</p>
        <Catalog creators={creators} />
      </main>
      <Footer />
    </>
  );
}
