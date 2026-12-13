import { TrackedLink } from "@/components/TrackedLink";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RecentResults } from "@/components/RecentResults";
import { IconArrowRight, IconBadgeCheck, IconHandshake, IconPin, IconTag } from "@/components/Icons";
import { getServerCopy } from "@/lib/i18n.server";
import { realCreatorCount } from "@/lib/creatorData";

// Страница зависит от cookie языка, поэтому рендерится на каждый запрос.
export const dynamic = "force-dynamic";
/** Счётчик показываем, когда реальных блогеров уже достаточно. */
const COUNTER_MIN = 15;

const WHY_ICONS = [IconBadgeCheck, IconPin, IconTag, IconHandshake];

export default async function HomePage() {
  const { copy } = await getServerCopy();
  const t = copy.home;
  const realCount = await realCreatorCount().catch(() => 0);
  return (
    <>
      <Header />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-accent/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -left-40 top-40 h-80 w-80 rounded-full bg-ok-strong/10 blur-3xl" />
          <div className="container-page relative pb-14 pt-10 sm:pb-20 sm:pt-16">
          <div className="max-w-3xl">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1 text-sm font-semibold text-ink-muted shadow-soft">
              <span className="h-2 w-2 rounded-full bg-ok-strong" aria-hidden />
              {t.badge}
            </span>
            <h1 className="text-[2rem] font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              {t.h1}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-muted sm:text-xl">{t.subtitle}</p>
            <div className="mt-8 flex flex-col items-start gap-3">
              <TrackedLink href="/request" event="business_cta_click" place="hero" className="btn-primary w-full px-7 text-lg xs:w-auto">
                {t.cta}
                <IconArrowRight />
              </TrackedLink>
              <p className="text-sm text-ink-faint">{t.ctaNote}</p>
              {realCount >= COUNTER_MIN && (
                <p className="text-sm font-semibold text-ok">{t.counter(realCount)}</p>
              )}
              <div className="mt-2 flex w-full flex-col gap-3 xs:w-auto xs:flex-row">
                <TrackedLink href="/bloggers" event="business_cta_click" place="hero_catalog" className="btn-secondary w-full xs:w-auto">
                  {t.catalogCta}
                </TrackedLink>
                <TrackedLink href="/creator/join" event="creator_cta_click" place="hero" className="btn-secondary w-full xs:w-auto">
                  {t.creatorCta}
                </TrackedLink>
              </div>
            </div>
            <RecentResults className="mt-8 max-w-xl" />
          </div>
          </div>
        </section>

        {/* Как это работает */}
        <section id="how" className="scroll-mt-20 border-y border-line/70 bg-surface py-14 sm:py-20">
          <div className="container-page">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.howTitle}</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {t.how.map((step, i) => (
                <li key={step.title} className="rounded-card border border-line bg-page p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-lg font-extrabold text-accent-ink">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Почему AdMatch */}
        <section className="py-14 sm:py-20">
          <div className="container-page">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.whyTitle}</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {t.why.map((item, i) => {
                const Icon = WHY_ICONS[i];
                return (
                  <div key={item.title} className="card p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
                      <Icon className="h-6 w-6" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                    <p className="mt-2 leading-relaxed text-ink-muted">{item.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Финальный CTA */}
        <section className="container-page pb-16">
          <div className="rounded-card bg-contrast px-6 py-10 text-center text-white sm:px-12 sm:py-14">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t.finalTitle}</h2>
            <TrackedLink href="/request" event="business_cta_click" place="final" className="btn-primary mt-6 w-full px-7 text-lg xs:w-auto">
              {t.finalCta}
              <IconArrowRight />
            </TrackedLink>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
