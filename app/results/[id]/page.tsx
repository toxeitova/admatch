import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ResultsView } from "@/components/ResultsView";
import { getResults } from "@/lib/data";
import { getLocale, getServerCopy } from "@/lib/locale.server";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getServerCopy()).meta.resultsTitle, robots: { index: false, follow: false } };
}

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getResults(id, await getLocale());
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
