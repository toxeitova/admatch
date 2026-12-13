import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ReviewForm } from "@/components/ReviewForm";
import { reviewTarget } from "@/lib/adminData";
import { readReviewToken } from "@/lib/auth";
import { getServerCopy } from "@/lib/locale.server";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const r = (await getServerCopy()).review;
  return { title: r.metaTitle, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = (await getServerCopy()).review;
  const id = readReviewToken(decodeURIComponent(token));
  const t = id ? await reviewTarget(id).catch(() => null) : null;
  return (
    <>
      <Header />
      <main className="container-page max-w-xl py-8 sm:py-12">
        {!t || t.status !== "deal" ? (
          <div className="card p-6"><h1 className="text-2xl font-extrabold">{r.invalidTitle}</h1><p className="mt-2 text-ink-muted">{r.invalidText}</p></div>
        ) : t.rating != null ? (
          <div className="card p-6"><h1 className="text-2xl font-extrabold">{r.savedTitle}</h1><p className="mt-2 text-ink-muted">{r.savedText}</p></div>
        ) : (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight">{r.title(t.creators?.handle ?? "")}</h1>
            <p className="mt-2 text-ink-muted">{t.requests?.business_name || t.requests?.product}. {r.subtitle}</p>
            <div className="mt-6"><ReviewForm token={decodeURIComponent(token)} /></div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
