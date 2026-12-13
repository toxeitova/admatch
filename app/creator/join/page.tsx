import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/creator/JoinForm";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getCreatorId } from "@/lib/creatorSession";
import { getServerCopy } from "@/lib/locale.server";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getServerCopy()).creator.meta.join };
}

export default async function JoinPage() {
  if (await getCreatorId()) redirect("/creator");
  const t = (await getServerCopy()).creator.join;
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.h1}</h1>
        <p className="mt-3 text-lg text-ink-muted">
          {t.subtitle}
        </p>
        <div className="mt-6">
          <JoinForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
