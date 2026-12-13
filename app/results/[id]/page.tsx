import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ResultsView } from "@/components/ResultsView";
import { getServerCopy } from "@/lib/i18n.server";
import { getResults } from "@/lib/data";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const { copy } = await getServerCopy();
  return { title: copy.meta.resultsTitle, robots: { index: false, follow: false } };
}

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { copy } = await getServerCopy();
  const data = await getResults(id, copy);
  if (!data) notFound();

  return (
    <>
      <Header />
      <main className="container-page max-w-3xl py-8 sm:py-12">
        <ResultsView request={data.request} matches={data.matches} />
      </main>
      <Footer />
    </>
  );
}
