import type { Metadata } from "next";
import { ForgotForm } from "@/components/creator/ForgotForms";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getServerCopy } from "@/lib/locale.server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getServerCopy()).creator.meta.forgot };
}

export default async function ForgotPage() {
  const t = (await getServerCopy()).creator.forgot;
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.h1}</h1>
        <p className="mt-2 text-ink-muted">{t.subtitle}</p>
        <div className="mt-6"><ForgotForm /></div>
      </main>
      <Footer />
    </>
  );
}
