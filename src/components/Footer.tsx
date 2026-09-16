import Link from "next/link";
import Image from "next/image";
import { getServerT } from "@/lib/i18nServer";

export default async function Footer() {
  const { t } = await getServerT();
  const today = new Date().toISOString().slice(0, 10);

  const POPULAR_ROUTES = [
    "Phnom Penh to Siem Reap",
    "Phnom Penh to Sihanoukville",
    "Phnom Penh to Battambang",
    "Phnom Penh to Kampot",
    "Phnom Penh to Poipet",
    "Phnom Penh to Koh Kong",
    "Phnom Penh to Kep",
    "Phnom Penh to Kampong Cham",
    "Siem Reap to Sihanoukville",
    "Siem Reap to Battambang",
  ];

  const OPERATORS = [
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
    <footer className="mt-16 border-t border-line bg-mist/70">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 text-sm md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5 text-xl font-extrabold text-brand">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="14" rx="2" />
                <path d="M3 10h18M7 17v3M17 17v3" />
              </svg>
            </span>
            GreenBus
          </div>
          <p className="mt-3 leading-relaxed text-ink-soft">{t("footer.description")}</p>
          <p className="mt-4 text-xs text-ink-soft">{t("footer.payments")}:</p>
          <div className="mt-2">
            <Image src="/khqr.svg" alt="KHQR" width={96} height={44} className="h-9 w-auto" />
          </div>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("footer.popularRoutes")}</h3>
          <ul className="space-y-2">
            {POPULAR_ROUTES.map((r) => {
              const [from, to] = r.split(" to ");
              return (
                <li key={r}>
                  <Link
                    href={`/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${today}`}
                    className="text-ink-soft transition-colors hover:text-brand"
                  >
                    {r}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("footer.topOperators")}</h3>
          <ul className="space-y-2">
            {OPERATORS.map((o) => (
              <li key={o} className="text-ink-soft">{o}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("footer.about")}</h3>
          <ul className="space-y-2">
            <li><Link href="/" className="text-ink-soft hover:text-brand">{t("footer.aboutUs")}</Link></li>
            <li><Link href="/" className="text-ink-soft hover:text-brand">{t("footer.contactUs")}</Link></li>
            <li><Link href="/#faq" className="text-ink-soft hover:text-brand">{t("footer.support")}</Link></li>
            <li><Link href="/" className="text-ink-soft hover:text-brand">{t("footer.terms")}</Link></li>
            <li><Link href="/" className="text-ink-soft hover:text-brand">{t("footer.privacy")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-6 text-center text-xs text-ink-soft">{t("footer.rights")}</div>
    </footer>
  );
}