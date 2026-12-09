import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ReviewForm } from "@/components/ReviewForm";
import { reviewTarget } from "@/lib/adminData";
import { readReviewToken } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Оцените блогера — AdMatch", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const id = readReviewToken(decodeURIComponent(token));
  const t = id ? await reviewTarget(id).catch(() => null) : null;
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        {!t || t.status !== "deal" ? (
          <div className="card p-6"><h1 className="text-2xl font-extrabold">Ссылка не работает</h1><p className="mt-2 text-ink-muted">Возможно, она устарела. Напишите команде AdMatch, мы пришлём новую.</p></div>
        ) : t.rating != null ? (
          <div className="card p-6"><h1 className="text-2xl font-extrabold">Спасибо!</h1><p className="mt-2 text-ink-muted">Отзыв уже сохранён.</p></div>
        ) : (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight">Как прошла реклама у @{t.creators?.handle}?</h1>
            <p className="mt-2 text-ink-muted">{t.requests?.business_name || t.requests?.product}. Ваш отзыв увидят другие бизнесы на карточке блогера.</p>
            <div className="mt-6"><ReviewForm token={decodeURIComponent(token)} /></div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
