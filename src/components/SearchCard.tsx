"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CityPicker from "@/components/CityPicker";
import type { CityOption } from "@/components/CityPicker";
import { SwapIcon, SearchIcon } from "@/components/icons";
import { today, tomorrow } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";

export default function SearchCard({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [cities, setCities] = useState<CityOption[]>([]);
  const [from, setFrom] = useState(params?.get("from") ?? "Phnom Penh");
  const [to, setTo] = useState(params?.get("to") ?? "Siem Reap");
  const [date, setDate] = useState(params?.get("date") ?? today());
  const [returnDate, setReturnDate] = useState(params?.get("return") ?? "");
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
    if (returnDate) q.set("return", returnDate);
    router.push(`/search?${q.toString()}`);
  }

  return (
    <div className={`mx-auto w-full max-w-4xl ${compact ? "" : "shadow-lift"}`}>
      <form
        onSubmit={submit}
        className="rounded-2xl border border-line bg-white p-6 sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-[1fr_auto_1fr_auto_auto] sm:items-end">
          <div>
            <label className="rb-label">{t("search.from")}</label>
            <CityPicker
              cities={cities}
              value={from}
              onChange={setFrom}
              placeholder={t("search.departureCity")}
              emptyText={t("search.noCities")}
            />
          </div>

          <button
            type="button"
            onClick={swap}
            title={t("search.swap")}
            className="mt-1 hidden h-12 w-12 self-end items-center justify-center rounded-full border border-line bg-white text-brand transition-colors hover:border-brand hover:bg-mist sm:flex"
          >
            <SwapIcon className="w-5 h-5" />
          </button>

          <div>
            <label className="rb-label">{t("search.to")}</label>
            <CityPicker
              cities={cities}
              value={to}
              onChange={setTo}
              placeholder={t("search.destinationCity")}
              emptyText={t("search.noCities")}
            />
          </div>

          <div>
            <label className="rb-label">{t("search.dateOfJourney")}</label>
            <input
              type="date"
              min={today()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rb-input"
            />
          </div>

          <div>
            <label className="rb-label">{t("search.return")}</label>
            <input
              type="date"
              min={date || today()}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="rb-input"
            />
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2 text-sm font-medium text-ink-soft">
            <button type="button" onClick={() => setDate(today())} className="rounded-full border border-line bg-white px-4 py-2 text-brand transition-colors hover:border-brand/40">
              {t("search.today")}
            </button>
            <button type="button" onClick={() => setDate(tomorrow())} className="rounded-full border border-line bg-white px-4 py-2 text-brand transition-colors hover:border-brand/40">
              {t("search.tomorrow")}
            </button>
          </div>
          <button type="submit" className="rb-btn-primary text-base">
            <SearchIcon className="w-5 h-5" />
            {t("search.searchBuses")}
          </button>
        </div>
      </form>
    </div>
  );
}