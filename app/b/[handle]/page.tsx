import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { publicCreatorByHandle } from "@/lib/adminData";
import { PRICE_KEYS, PRICE_LABELS } from "@/lib/creatorValidation";
import { formatThousands } from "@/lib/format";
import { getLang } from "@/lib/i18n.server";

const T = {
  ru: { kicker: "Блогер на AdMatch", stats: "Статистика", checked: "✓ Проверена командой AdMatch", followers: "Подписчики", almaty: "Аудитория из Алматы", reels: "Просмотры Reels", stories: "Охват сторис", er: "Вовлечённость", age: "Возраст аудитории", prices: "Цены", prod: "Съёмка входит в цену.", reviews: "Отзывы бизнесов после сделок", reviewsN: "отзыв.", cta: "Подобрать блогеров для моего бизнеса", ig: "Профиль в Instagram", back: "← Все блогеры", note: "Связь с блогером идёт через команду AdMatch. На запуске сервис бесплатный." },
  kk: { kicker: "AdMatch блогері", stats: "Статистика", checked: "✓ AdMatch командасы тексерген", followers: "Жазылушылар", almaty: "Алматыдағы аудитория", reels: "Reels қаралымы", stories: "Сторис қамтуы", er: "Белсенділік", age: "Аудитория жасы", prices: "Бағалар", prod: "Түсірілім бағаға кіреді.", reviews: "Келісімнен кейінгі бизнес пікірлері", reviewsN: "пікір", cta: "Бизнесіме блогер таңдау", ig: "Instagram профилі", back: "← Барлық блогерлер", note: "Блогермен байланыс AdMatch командасы арқылы. Іске қосу кезінде сервис тегін." },
} as const;

// Язык из cookie: рендер на каждый запрос.
export const dynamic = "force-dynamic";
type P = { params: Promise<{ handle: string }> };

const num = (v: unknown) => (typeof v === "number" ? formatThousands(v) : "—");

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle } = await params;
  return { title: `@${handle} — блогер Алматы · AdMatch`, description: `Проверенная статистика и цены блогера @${handle} на AdMatch.` };
}

export default async function BloggerPage({ params }: P) {
  const { handle } = await params;
  if (!/^[a-z0-9._]{1,30}$/i.test(handle)) notFound();
  const data = await publicCreatorByHandle(handle).catch(() => null);
  if (!data) notFound();
  const c = data.creator as Record<string, unknown>;
  const t = T[await getLang()];
  const avg = data.reviews.length ? data.reviews.reduce((a, r) => a + r.rating, 0) / data.reviews.length : null;
  const stats = [
    [t.followers, num(c.followers)],
    [t.almaty, c.almaty_share_pct != null ? `${c.almaty_share_pct}%` : "—"],
    [t.reels, num(c.avg_reels_views)],
    [t.stories, num(c.stories_reach)],
    [t.er, c.er_pct != null ? `${c.er_pct}%` : "—"],
    [t.age, c.audience_age_from != null ? `${c.audience_age_from}–${c.audience_age_to}` : "—"],
  ];
  const prices = PRICE_KEYS.filter((k) => typeof c[k] === "number");
  return (
    <>
      <Header />
      <main className="container-page max-w-3xl py-8 sm:py-12">
        <Link href="/bloggers" className="text-sm font-semibold text-ink-muted hover:text-ink">{t.back}</Link>
        <p className="mt-4 text-sm font-semibold text-accent-ink">{t.kicker}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">@{String(c.handle)}</h1>
        {c.display_name ? <p className="mt-1 text-lg text-ink-muted">{String(c.display_name)}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {((c.niches as string[]) ?? []).map((x) => <span key={x} className="chip">{x}</span>)}
          {avg != null && <span className="rounded-full bg-gold-soft px-3 py-1 text-sm font-semibold text-gold">★ {avg.toFixed(1)} · {data.reviews.length} {t.reviewsN}</span>}
        </div>

        <section className="card mt-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-extrabold">{t.stats}</h2>
            <span className="text-sm text-ok">{t.checked}{c.data_checked_at ? ` ${String(c.data_checked_at)}` : ""}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map(([l, v]) => (
              <div key={l} className="rounded-xl bg-warm p-3">
                <div className="text-xs text-ink-muted">{l}</div>
                <div className="mt-1 text-xl font-extrabold">{v}</div>
              </div>
            ))}
          </div>
        </section>

        {prices.length > 0 && (
          <section className="card mt-4 p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">{t.prices}</h2>
            <ul className="mt-3 divide-y divide-line/70">
              {prices.map((k) => (
                <li key={k} className="flex justify-between py-2"><span>{PRICE_LABELS[k]}</span><b>{formatThousands(c[k] as number)} ₸</b></li>
              ))}
            </ul>
            {c.production_included ? <p className="mt-2 text-sm text-ink-muted">{t.prod}</p> : null}
          </section>
        )}

        {data.reviews.length > 0 && (
          <section className="card mt-4 p-5 sm:p-6">
            <h2 className="text-xl font-extrabold">{t.reviews}</h2>
            <ul className="mt-3 space-y-3">
              {data.reviews.map((r, i) => (
                <li key={i} className="rounded-xl bg-warm p-3 text-sm">
                  <div className="font-bold text-gold">{"★".repeat(r.rating)}</div>
                  {r.review && <p className="mt-1">«{r.review}»</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/request" className="btn-primary">{t.cta}</Link>
          <a href={`https://instagram.com/${String(c.handle)}`} target="_blank" rel="noopener noreferrer" className="btn-secondary">{t.ig}</a>
        </div>
        <p className="mt-3 text-sm text-ink-muted">{t.note}</p>
      </main>
      <Footer />
    </>
  );
}
