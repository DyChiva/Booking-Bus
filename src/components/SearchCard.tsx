"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CityPicker from "@/components/CityPicker";
import type { CityOption } from "@/components/CityPicker";
import DatePicker from "@/components/DatePicker";
import { SwapIcon, SearchIcon } from "@/components/icons";
import { today } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";

export default function SearchCard({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [cities, setCities] = useState<CityOption[]>([]);
  const [from, setFrom] = useState(params?.get("from") ?? "Phnom Penh");
  const [to, setTo] = useState(params?.get("to") ?? "Siem Reap");
  const [date, setDate] = useState(params?.get("date") ?? today());
  const [returnDate, setReturnDate] = useState(params?.get("returnDate") ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cities")
      .then((r) => r.json())
      .then((d) => setCities(d.cities))
      .catch(() => {});
  }, []);

  function swap() {
    setFrom(to);
    setTo(from);
  }

  function changeDate(v: string) {
    setDate(v);
    if (returnDate && returnDate < v) setReturnDate(v);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!from || !to) {
      setError(t("search.errors.chooseRoute"));
      return;
    }
    if (from === to) {
      setError(t("search.errors.sameCity"));
      return;
    }
    if (!date) {
      setError(t("search.errors.chooseDate"));
      return;
    }
    const q = new URLSearchParams({ from, to, date });
    if (returnDate) q.set("returnDate", returnDate);
    router.push(`/search?${q.toString()}`);
  }

  const fieldCell = "flex min-w-0 flex-col justify-center gap-1 px-5 py-3 text-left";
  const fieldLabel = "text-xs font-semibold text-ink-soft";

  return (
    <div className={`mx-auto w-full max-w-6xl ${compact ? "" : "shadow-lift"}`}>
      <form
        onSubmit={submit}
        className="rounded-2xl border border-line bg-white shadow-card"
      >
        <div className="grid grid-cols-2 lg:flex lg:flex-row lg:items-stretch lg:divide-x lg:divide-line">
          <div className={`${fieldCell} flex-1`}>
            <span className={fieldLabel}>{t("search.from")}</span>
            <CityPicker
              bare
              wide
              cities={cities}
              value={from}
              onChange={setFrom}
              placeholder={t("search.departureCity")}
              emptyText={t("search.noCities")}
            />
          </div>

          <div className={`${fieldCell} relative flex-1`}>
            <span className={fieldLabel}>{t("search.to")}</span>
            <CityPicker
              bare
              wide
              align="right"
              cities={cities}
              value={to}
              onChange={setTo}
              placeholder={t("search.destinationCity")}
              emptyText={t("search.noCities")}
            />
            <button
              type="button"
              onClick={swap}
              title={t("search.swap")}
              className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-brand shadow-card ring-1 ring-line transition-colors hover:bg-mist lg:flex"
            >
              <SwapIcon className="w-4 h-4" />
            </button>
          </div>

          <div className={`${fieldCell} flex-1`}>
            <span className={fieldLabel}>{t("search.dateOfJourney")}</span>
            <DatePicker
              value={date}
              onChange={changeDate}
              min={today()}
              placeholder={t("search.dateOfJourney")}
            />
          </div>

          <div className={`${fieldCell} flex-1`}>
            <span className={fieldLabel}>{t("search.returnDate")}</span>
            <DatePicker
              value={returnDate}
              onChange={setReturnDate}
              min={date || today()}
              placeholder={t("search.returnDate")}
            />
          </div>

          <div className="col-span-2 rounded-b-2xl p-3 lg:flex lg:min-w-[13rem] lg:rounded-tr-2xl lg:rounded-br-2xl lg:px-4 lg:py-4">
            <button type="submit" className="rb-btn-primary flex h-12 w-full items-center justify-center gap-2 px-8 text-base lg:h-full">
              <SearchIcon className="w-5 h-5" />
              {t("search.searchBuses")}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        </div>
      </form>
    </div>
  );
}