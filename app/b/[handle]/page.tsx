import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { unstable_cache } from "next/cache";
import { publicCreatorByHandle } from "@/lib/adminData";
import { PRICE_KEYS } from "@/lib/creatorValidation";
import { formatDate, formatThousands } from "@/lib/format";
import { getLocale, getServerCopy } from "@/lib/locale.server";
import type { Niche } from "@/lib/niches";

// Страница зависит от языка (cookie), поэтому данные блогера кэшируем отдельно, на 5 минут.
const cachedCreator = unstable_cache((handle: string) => publicCreatorByHandle(handle), ["public-creator"], { revalidate: 300 });
type P = { params: Promise<{ handle: string }> };

const num = (v: unknown) => (typeof v === "number" ? formatThousands(v) : "—");

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle } = await params;
  const t = (await getServerCopy()).blogger;
  return { title: t.metaTitle(handle), description: t.metaDescription(handle) };
}

export default async function BloggerPage({ params }: P) {
  const { handle } = await params;
  if (!/^[a-z0-9._]{1,30}$/i.test(handle)) notFound();
  const data = await cachedCreator(handle).catch(() => null);
  if (!data) notFound();
  const [copy, locale] = await Promise.all([getServerCopy(), getLocale()]);
  const t = copy.blogger;
  const c = data.creator as Record<string, unknown>;
  const avg = data.reviews.length ? data.reviews.reduce((a, r) => a + r.rating, 0) / data.reviews.length : null;
  const stats = [
    [t.stats.followers, num(c.followers)],
    [t.stats.almaty, c.almaty_share_pct != null ? `${c.almaty_share_pct}%` : "—"],
    [t.stats.reels, num(c.avg_reels_views)],
    [t.stats.stories, num(c.stories_reach)],
    [t.stats.er, c.er_pct != null ? `${c.er_pct}%` : "—"],
    [t.stats.age, c.audience_age_from != null ? `${c.audience_age_from}–${c.audience_age_to}` : "—"],
  ];
  const prices = PRICE_KEYS.filter((k) => typeof c[k] === "number");
  return (
    <>
      <Header />
      <main className="container-page max-w-3xl py-8 sm:py-12">
        <p className="text-sm font-semibold text-accent-ink">{t.eyebrow}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">@{String(c.handle)}</h1>
        {c.display_name ? <p className="mt-1 text-lg text-ink-muted">{String(c.display_name)}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {((c.niches as string[]) ?? []).map((x) => <span key={x} className="chip">{copy.niches[x as Niche] ?? x}</span>)}
          {avg != null && <span className="rounded-full bg-[#FFF4D6] px-3 py-1 text-sm font-semibold text-[#7A5200]">★ {avg.toFixed(1)} · {t.reviewsShort(data.reviews.length)}</span>}
        </div>

        <section className="card mt-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-extrabold">{t.statsTitle}</h2>
            <span className="text-sm text-[#1E6B47]">{t.verified(typeof c.data_checked_at === "string" ? formatDate(c.data_checked_at, locale) : "")}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map(([l, v]) => (
              <div key={l} className="rounded-xl bg-[#F7F4F0] p-3">
                <div className="text-xs text-ink-muted">{l}</div>
                <div className="mt-1 text-xl font-extrabold">{v}</div>
              </div>
            ))}
          </div>
        </section>

        {prices.length > 0 && (
          <section className="card mt-4 p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">{t.pricesTitle}</h2>
            <ul className="mt-3 divide-y divide-line/70">
              {prices.map((k) => (
                <li key={k} className="flex justify-between py-2"><span>{copy.priceLabels[k]}</span><b>{formatThousands(c[k] as number)} ₸</b></li>
              ))}
            </ul>
            {c.production_included ? <p className="mt-2 text-sm text-ink-muted">{t.productionIncluded}</p> : null}
          </section>
        )}

        {data.reviews.length > 0 && (
          <section className="card mt-4 p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">{t.reviewsTitle}</h2>
            <ul className="mt-3 space-y-3">
              {data.reviews.map((r, i) => (
                <li key={i} className="rounded-xl bg-[#F7F4F0] p-3 text-sm">
                  <div className="font-bold text-[#7A5200]">{"★".repeat(r.rating)}</div>
                  {r.review && <p className="mt-1">«{r.review}»</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/request" className="btn-primary">{t.cta}</Link>
          <a href={`https://instagram.com/${String(c.handle)}`} target="_blank" rel="noopener noreferrer" className="btn-secondary">{t.instagram}</a>
        </div>
        <p className="mt-3 text-sm text-ink-muted">{t.note}</p>
      </main>
      <Footer />
    </>
  );
}
