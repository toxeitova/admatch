import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/creator/LoginForm";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getCreatorId } from "@/lib/creatorSession";
import { getServerCopy } from "@/lib/locale.server";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getServerCopy()).creator.meta.login };
}

export default async function LoginPage() {
  if (await getCreatorId()) redirect("/creator");
  const t = (await getServerCopy()).creator.login;
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.h1}</h1>
        <div className="mt-6">
          <LoginForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
