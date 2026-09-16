import { Suspense } from "react";
import SearchCard from "@/components/SearchCard";
import { CheckIcon, StarIcon } from "@/components/icons";
import { getServerT } from "@/lib/i18nServer";

export default async function HomePage() {
  const { t, messages } = await getServerT();

  const steps = messages.home.steps;
  const features = messages.home.features;
  const faqs = messages.home.faqs;
  const operators = [
    "Virak Buntham Express",
    "Giant Ibis",
    "Mekong Express",
    "Capital Tour",
    "Phnom Penh Sorya",
    "Larryta Express",
    "Golden Star Transport",
    "Asia Van Transfer",
  ];

  return (
    <>
      {/* Hero */}
      <section className="border-b border-line bg-canvas">
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 text-center sm:pt-20">
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-ink sm:text-6xl">
            {t("home.hero.title")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            {t("home.hero.subtitle")}
          </p>
          <div className="mt-10">
            <Suspense fallback={null}>
              <SearchCard />
            </Suspense>
          </div>
          <p className="mt-8 flex items-center justify-center gap-2 text-sm text-ink-soft">
            <CheckIcon className="h-4 w-4 text-brand" />
            {t("home.hero.trustTickets")}
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-ink">{t("home.stepsTitle")}</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="rb-card p-7 text-center transition-transform duration-200 hover:-translate-y-1 hover:shadow-lift">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand text-lg font-bold text-white shadow-sm">
                {i + 1}
              </div>
              <h3 className="mt-4 text-lg font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Promo strip */}
      <section className="border-y border-gold/20 bg-gold-soft">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-4 py-12 text-center sm:flex-row sm:text-left">
          <div>
            <p className="flex items-center justify-center gap-2 text-xl font-bold text-ink sm:justify-start">
              <StarIcon filled className="text-gold" /> {t("home.promo.title")}
            </p>
            <p className="mt-1 text-[15px] text-ink-soft">{t("home.promo.subtitle")}</p>
          </div>
          <span className="rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-white shadow-sm">
            {t("home.promo.badge")}
          </span>
        </div>
      </section>

      {/* Why choose */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-ink">{t("home.featuresTitle")}</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="rb-card flex gap-5 p-7 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-sm">
                <CheckIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink">{f.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular operators */}
      <section className="border-y border-line bg-mist/40 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold text-ink">{t("home.operatorsTitle")}</h2>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            {operators.map((o) => (
              <span
                key={o}
                className="rounded-xl border border-line bg-white px-5 py-2.5 text-[15px] font-medium text-ink-soft"
              >
                {o}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-ink">{t("home.faqTitle")}</h2>
        <div className="mt-10 space-y-4">
          {faqs.map((f) => (
            <details key={f.q} className="rb-card p-6">
              <summary className="cursor-pointer text-lg font-bold text-ink">{f.q}</summary>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}