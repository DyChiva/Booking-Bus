import { Suspense } from "react";
import Link from "next/link";
import SearchCard from "@/components/SearchCard";
import ServiceTabs from "@/components/ServiceTabs";
import { getServerT } from "@/lib/i18nServer";

export default async function HomePage() {
  const { t, messages } = await getServerT();

  const faqs = messages.home.faqs;
  const places = [
    {
      tag: "Siem Reap",
      title: "Angkor Wat",
      desc: "Watch sunrise over the world's largest temple complex.",
      image: "https://images.unsplash.com/photo-1780821652387-e37c596f1fbd?w=800&q=70&auto=format&fit=crop",
    },
    {
      tag: "Sihanoukville",
      title: "Koh Rong",
      desc: "Powder-white sand, turquoise bays and glowing plankton.",
      image: "https://images.unsplash.com/photo-1657027538728-0d4db32d87da?w=800&q=70&auto=format&fit=crop",
    },
    {
      tag: "Kampong Speu",
      title: "Kirirom",
      desc: "Pine forests, waterfalls and cool mountain air.",
      image: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/1_Kirirom_nation_park_21-11-2010_-_panoramio.jpg/1280px-1_Kirirom_nation_park_21-11-2010_-_panoramio.jpg",
    },
    {
      tag: "Kampong Thom",
      title: "Tonlé Sap",
      desc: "Float through stilt-house villages on Southeast Asia's great lake.",
      image: "https://images.unsplash.com/photo-1704103259506-6c0ca4d6dca4?w=800&q=70&auto=format&fit=crop",
    },
    {
      tag: "Kampot",
      title: "Kampot Riverside",
      desc: "Slow evenings along the river, pepper farms and French shophouses.",
      image: "https://images.unsplash.com/photo-1786954431605-f97ecd5ae5ae?w=800&q=70&auto=format&fit=crop",
    },
    {
      tag: "Battambang",
      title: "Bamboo Train",
      desc: "Ride the bamboo railway through paddy fields and past villages.",
      image: "https://images.unsplash.com/photo-1488261171523-da9009b24bdc?w=800&q=70&auto=format&fit=crop",
    },
    {
      tag: "Kep",
      title: "Kep Crab Market",
      desc: "Fresh blue crabs at sunset on Cambodia's seaside riviera.",
      image: "https://images.unsplash.com/photo-1579457870306-d0a167f5c1c4?w=800&q=70&auto=format&fit=crop",
    },
    {
      tag: "Banlung",
      title: "Yeak Laom",
      desc: "Swim in a volcanic crater lake ringed by hill-tribe jungle.",
      image: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Yak_Loum.jpg/1280px-Yak_Loum.jpg",
    },
  ];

  const todayStr = new Date().toISOString().slice(0, 10);

  const countries = [
    {
      tag: "Vietnam",
      title: "Ho Chi Minh City",
      desc: "Neon energy, French colonial charm and Banh Mi on every corner.",
      image: "https://picsum.photos/seed/hochiminh/800/600",
    },
    {
      tag: "Vietnam",
      title: "Hanoi",
      desc: "Padded lakes, ancient Old Quarter and pho you will dream about.",
      image: "https://picsum.photos/seed/hanoi/800/600",
    },
    {
      tag: "Laos",
      title: "Vientiane",
      desc: "Laid-back capital where golden stupas meet the Mekong breeze.",
      image: "https://picsum.photos/seed/vientiane/800/600",
    },
    {
      tag: "Laos",
      title: "Luang Prabang",
      desc: "Temple-lined streets, waterfalls and the ancient royal city.",
      image: "https://picsum.photos/seed/luangprabang/800/600",
    },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative border-b border-line">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center bg-[url('/images/background.jpeg')]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-ink/60" />
        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 text-center sm:pt-20">
          <h1 className="mx-auto mt-6 max-w-6xl text-4xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm sm:text-6xl">
            {t("home.hero.title")}
          </h1>
          {/* <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/85 drop-shadow-sm sm:text-lg">
            {t("home.hero.subtitle")}
          </p> */}
          <div className="mt-10 mx-auto max-w-7xl">
            <div className="mb-4 lg:hidden">
              <Suspense fallback={null}>
                <ServiceTabs />
              </Suspense>
            </div>
            <Suspense fallback={null}>
              <SearchCard />
            </Suspense>
          </div>
          {/* <p className="mt-8 flex items-center justify-center gap-2 text-sm text-white/80">
            <CheckIcon className="h-4 w-4 text-gold" />
            {t("home.hero.trustTickets")}
          </p> */}
        </div>
      </section>

      {/* Explore Cambodia */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-ink">{t("home.exploreTitle")}</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-ink-soft">{t("home.exploreSub")}</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {places.map((p) => (
            <Link
              key={p.title}
              href={`/search?from=Phnom%20Penh&to=${encodeURIComponent(p.tag)}&date=${todayStr}`}
              className="group relative block h-80 overflow-hidden rounded-2xl bg-mist shadow-card transition-shadow duration-300 hover:shadow-lift"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.image}
                alt={p.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                {/* <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                  {p.tag}
                </span> */}
                <h3 className="mt-3 text-xl font-extrabold text-white">{p.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/85">{p.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Beyond Cambodia */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-ink">{t("home.exploreCountriesTitle")}</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-ink-soft">{t("home.exploreCountriesSub")}</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {countries.map((c) => (
            <Link
              key={c.title}
              href={`/search?from=Phnom%20Penh&to=${encodeURIComponent(c.title)}&date=${todayStr}`}
              className="group relative block h-80 overflow-hidden rounded-2xl bg-mist shadow-card transition-shadow duration-300 hover:shadow-lift"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.image}
                alt={c.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                  {c.tag}
                </span>
                <h3 className="mt-3 text-xl font-extrabold text-white">{c.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/85">{c.desc}</p>
              </div>
            </Link>
          ))}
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