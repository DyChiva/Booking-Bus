import Link from "next/link";
import type { Metadata } from "next";
import { ClockIcon, MailIcon, PhoneIcon } from "@/components/icons";
import { getServerLang, getServerT } from "@/lib/i18nServer";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title:
      lang === "km"
        ? "ជំនួយ | cambobus"
        : lang === "zh"
          ? "帮助 | cambobus"
          : "Help | cambobus",
  };
}

export default async function HelpPage() {
  const { t } = await getServerT();

  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          {t("help.title")}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-ink-soft">{t("help.subtitle")}</p>
      </div>

      {/* Contact */}
      <div className="mx-auto mt-12 max-w-3xl">
        <div className="rounded-2xl border border-line bg-mist/60 p-8 text-center">
          <h2 className="text-2xl font-extrabold text-ink">{t("help.stillNeedTitle")}</h2>
          <p className="mt-2 text-sm text-ink-soft">{t("help.stillNeedDesc")}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-5 shadow-card">
              <PhoneIcon className="mx-auto h-6 w-6 text-brand" />
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("help.phone")}</p>
              <p className="mt-1 text-sm font-semibold text-ink">{t("help.phoneLabel")}</p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-card">
              <MailIcon className="mx-auto h-6 w-6 text-brand" />
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("help.email")}</p>
              <p className="mt-1 text-sm font-semibold text-ink">{t("help.emailLabel")}</p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-card">
              <ClockIcon className="mx-auto h-6 w-6 text-brand" />
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-ink-soft">{t("help.supportHours")}</p>
              <p className="mt-1 text-sm font-semibold text-ink">{t("help.supportHoursDesc")}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 text-center">
        <Link href="/" className="rb-btn-outline">
          {t("help.backHome")}
        </Link>
      </div>
    </div>
  );
}