import type { Metadata } from "next";
import { ForgotForm } from "@/components/creator/ForgotForms";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export const metadata: Metadata = { title: "Восстановить пароль — AdMatch" };

export default function ForgotPage() {
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">Восстановить пароль</h1>
        <p className="mt-2 text-ink-muted">Пришлём ссылку для нового пароля на вашу почту.</p>
        <div className="mt-6"><ForgotForm /></div>
      </main>
      <Footer />
    </>
  );
}
