import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/creator/ForgotForms";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Новый пароль — AdMatch", referrer: "no-referrer" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">Новый пароль</h1>
        <div className="mt-6">
          {/^[A-Za-z0-9_-]{40,60}$/.test(token) ? (
            <ResetForm token={token} />
          ) : (
            <div className="card p-5 sm:p-7">
              <p>Ссылка неверная. <Link href="/creator/forgot" className="font-bold text-accent-ink underline">Запросите новую</Link>.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
