import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/creator/ForgotForms";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getServerCopy } from "@/lib/locale.server";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getServerCopy()).creator.meta.reset, referrer: "no-referrer" };
}

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  const t = (await getServerCopy()).creator.reset;
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.h1}</h1>
        <div className="mt-6">
          {/^[A-Za-z0-9_-]{40,60}$/.test(token) ? (
            <ResetForm token={token} />
          ) : (
            <div className="card p-5 sm:p-7">
              <p>{t.badLink} <Link href="/creator/forgot" className="font-bold text-accent-ink underline">{t.requestNew}</Link>.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
