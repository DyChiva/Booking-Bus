"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import SearchCard from "@/components/SearchCard";
import BusCard from "@/components/BusCard";
import BookingStepper from "@/components/BookingStepper";
import { ArrowRightIcon, XIcon } from "@/components/icons";
import { dateInput, formatCurrency, formatDate, formatDuration } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import type { Trip } from "@/lib/types";

type SortKey = "departure" | "fare" | "rating";

interface TripPayload {
  trips: Trip[];
  from: string;
  to: string;
  date: string;
}

export default function SearchResults() {
  const { t } = useI18n();
  const params = useSearchParams();
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const date = params.get("date") ?? dateInput();
  const returnDate = params.get("return") ?? "";

  if (!from || !to) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-ink-soft">{t("search.results.invalidRoute")}</p>
        <Link href="/" className="mt-4 inline-block rb-btn-outline">
          {t("common.backHome")}
        </Link>
      </div>
    );
  }

  return (
    <ResultsBody
      key={`${from}->${to}|${date}|${returnDate}`}
      from={from}
      to={to}
      date={date}
      returnDate={returnDate}
    />
  );
}

function ResultsBody({
  from,
  to,
  date,
  returnDate,
}: {
  from: string;
  to: string;
  date: string;
  returnDate: string;
}) {
  const { t, lang } = useI18n();
  const [onward, setOnward] = useState<TripPayload | null>(null);
  const [returnTrips, setReturnTrips] = useState<TripPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"onward" | "return">("onward");
  const [sort, setSort] = useState<SortKey>("departure");
  const [busTypes, setBusTypes] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/search?${new URLSearchParams({ from, to, date })}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Search failed");
        return d as TripPayload;
      })
      .then((d) => {
        if (!cancelled) setOnward(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Search failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    if (returnDate) {
      fetch(`/api/search?${new URLSearchParams({ from: to, to: from, date: returnDate })}`)
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw new Error(d.error || "Search failed");
          return d as TripPayload;
        })
        .then((d) => {
          if (!cancelled) setReturnTrips(d);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [from, to, date, returnDate]);

  const current = tab === "return" && returnTrips ? returnTrips : onward;

  const busTypeOptions = useMemo(() => {
    if (!current || current.trips.length === 0) return [];
    return [...new Set(current.trips.map((t) => t.busType))];
  }, [current]);

  const activeBusTypes = useMemo(
    () => busTypes.filter((bt) => busTypeOptions.includes(bt)),
    [busTypes, busTypeOptions]
  );

  const trips = useMemo(() => {
    if (!current) return [];
    let list = current.trips.filter(
      (t) =>
        (!activeBusTypes.length || activeBusTypes.includes(t.busType)) &&
        (maxPrice == null || t.price <= maxPrice)
    );
    list = [...list].sort((a, b) => {
      if (sort === "fare") return a.price - b.price;
      if (sort === "rating") return b.operatorRating - a.operatorRating;
      return a.departTime.localeCompare(b.departTime);
    });
    return list;
  }, [current, sort, activeBusTypes, maxPrice]);

  const maxAvailablePrice = useMemo(() => {
    if (!current || current.trips.length === 0) return 100;
    return Math.max(...current.trips.map((t) => t.price));
  }, [current]);

  const sliderMax = Math.max(round5(maxAvailablePrice), 20);
  const filtersActive = activeBusTypes.length > 0 || maxPrice != null;
  const activeFilterCount = activeBusTypes.length + (maxPrice != null ? 1 : 0);
  const clearFilters = () => {
    setBusTypes([]);
    setMaxPrice(null);
  };
  const toggleBusType = (bt: string) =>
    setBusTypes((prev) => (prev.includes(bt) ? prev.filter((x) => x !== bt) : [...prev, bt]));

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    if (current) for (const tr of current.trips) m.set(tr.busType, (m.get(tr.busType) ?? 0) + 1);
    return m;
  }, [current]);

  const routeStats = useMemo(() => {
    if (!current || current.trips.length === 0) return null;
    const prices = current.trips.map((t) => t.price);
    const durations = current.trips.map((t) => t.durationMin);
    const times = current.trips.map((t) => t.departTime).sort();
    return {
      cheapest: Math.min(...prices),
      avgDuration: Math.round(durations.reduce((a, b) => a + b, 0) / durations.length),
      first: times[0],
      last: times[times.length - 1],
      count: current.trips.length,
    };
  }, [current]);

  const loaded = tab === "onward" ? !!onward : !!returnTrips;
  const total = current?.trips.length ?? 0;
  const listKey = `${sort}|${[...activeBusTypes].sort().join(",")}|${maxPrice ?? "any"}`;

  const filterPanel = (
    <div className="rb-card p-6 lg:sticky lg:top-28">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-ink">{t("search.results.filters")}</h3>
        {filtersActive && (
          <button
            onClick={clearFilters}
            className="text-xs font-semibold text-brand hover:text-royal"
          >
            {t("search.results.clearFilters")}
          </button>
        )}
      </div>

      {busTypeOptions.length > 0 && (
        <div className="mt-6">
          <p className="rb-label">{t("search.results.busType")}</p>
          <div className="space-y-1.5">
            {busTypeOptions.map((bt) => {
              const checked = busTypes.includes(bt);
              return (
                <label
                  key={bt}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-sm transition-colors hover:bg-mist ${
                    checked ? "bg-mist" : ""
                  }`}
                >
                  <span className="flex items-center gap-2 text-ink">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setBusTypes((prev) =>
                          e.target.checked ? [...prev, bt] : prev.filter((x) => x !== bt)
                        )
                      }
                      className="h-5 w-5 rounded accent-brand"
                    />
                    {t(`search.results.busTypes.${bt}`)}
                  </span>
                  <span className="rounded-full bg-mist px-1.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                    {counts.get(bt) ?? 0}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {loaded && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <p className="rb-label">{t("search.results.maxFare")}</p>
            {maxPrice != null && (
              <button
                onClick={() => setMaxPrice(null)}
                className="text-xs font-semibold text-brand hover:text-royal"
              >
                {t("search.results.reset")}
              </button>
            )}
          </div>
          <input
            type="range"
            min={10}
            max={sliderMax}
            step={5}
            value={maxPrice ?? sliderMax}
            onChange={(e) => {
              const v = Number(e.target.value);
              setMaxPrice(v >= sliderMax ? null : v);
            }}
            className="w-full accent-brand"
          />
          <p className="text-xs text-ink-soft">
            {t("search.results.upTo", {
              price: `$${(maxPrice ?? maxAvailablePrice).toFixed(0)}`,
            })}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BookingStepper step="search" />

      <div className="mt-10 text-center">
        <h1 className="flex flex-wrap items-center justify-center gap-2 text-2xl font-extrabold text-ink sm:text-3xl">
          <span>{from}</span>
          <ArrowRightIcon className="w-5 h-5 rotate-90 text-brand sm:rotate-0" />
          <span>{to}</span>
        </h1>
        <p className="mt-2 text-base text-ink-soft">
          {formatDate(date, lang)}
          {returnDate ? ` · ${t("search.results.tabReturn")} ${formatDate(returnDate, lang)}` : ""}
        </p>
      </div>

      <div className="mt-5">
        <SearchCard compact />
      </div>

      {returnDate && (
        <div className="mt-8 flex gap-2 border-b border-line">
          {(["onward", "return"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`-mb-px rounded-t-lg border-b-2 px-6 py-3 text-base font-bold transition-colors ${
                tab === key
                  ? "border-brand bg-white text-brand"
                  : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {key === "onward" ? t("search.results.tabOnward") : t("search.results.tabReturn")} (
              {(key === "onward" ? onward?.trips.length ?? 0 : returnTrips?.trips.length ?? 0)})
            </button>
          ))}
        </div>
      )}

      {routeStats && (
        <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-line bg-white p-5 md:grid-cols-4 md:p-6">
          {[
            { label: t("search.results.cheapest"), value: formatCurrency(routeStats.cheapest) },
            { label: t("search.results.avgDuration"), value: formatDuration(routeStats.avgDuration) },
            { label: t("search.results.firstLastBus"), value: `${routeStats.first} – ${routeStats.last}` },
            { label: t("search.results.dailyServices"), value: String(routeStats.count) },
          ].map((s, i) => (
            <div key={s.label} className={`px-4 ${i > 0 ? "border-l border-line" : ""}`}>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">{s.label}</p>
              <p className="mt-1.5 text-lg font-extrabold text-ink">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <aside className="hidden w-[21rem] shrink-0 lg:block">{filterPanel}</aside>

        <div className="flex-1">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[15px] text-ink-soft">
              {loading || !loaded
                ? t("search.results.searching")
                : filtersActive
                  ? t("search.results.showingOf", { shown: trips.length, total })
                  : t("search.results.found", { count: trips.length })}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                className="rb-btn-outline !px-4 !py-2 text-sm lg:hidden"
              >
                <span>
                  {t("search.results.filters")}
                  {activeFilterCount > 0 && (
                    <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </span>
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="rb-input !w-auto !px-4 !py-2 text-sm"
              >
                <option value="departure">{t("search.results.sortDeparture")}</option>
                <option value="fare">{t("search.results.sortFare")}</option>
                <option value="rating">{t("search.results.sortRating")}</option>
              </select>
            </div>
          </div>

          {filtersActive && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {activeBusTypes.map((bt) => (
                <button
                  key={bt}
                  type="button"
                  onClick={() => toggleBusType(bt)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-mist px-3 py-1 text-xs font-semibold text-brand transition-colors hover:bg-white"
                >
                  {t(`search.results.busTypes.${bt}`)}
                  <XIcon className="h-3 w-3" />
                </button>
              ))}
              {maxPrice != null && (
                <button
                  type="button"
                  onClick={() => setMaxPrice(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-mist px-3 py-1 text-xs font-semibold text-brand transition-colors hover:bg-white"
                >
                  {t("search.results.upTo", { price: `$${maxPrice.toFixed(0)}` })}
                  <XIcon className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-ink-soft underline underline-offset-2 hover:text-ink"
              >
                {t("search.results.clearFilters")}
              </button>
            </div>
          )}

          {error && (
            <div className="rb-card p-8 text-center text-sm text-red-600">{error}</div>
          )}

          {loaded && !error && trips.length === 0 && (
            <div className="rb-card p-10 text-center">
              <p className="font-semibold text-ink">{t("search.results.noBusesTitle")}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
                {t("search.results.noBusesDesc")}
              </p>
              {filtersActive && (
                <button onClick={clearFilters} className="mt-4 rb-btn-outline text-sm">
                  {t("search.results.clearFilters")}
                </button>
              )}
            </div>
          )}

          {!loaded && !error && (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rb-card h-32 animate-pulse bg-mist" />
              ))}
            </div>
          )}

          <div key={listKey} className="rb-fade space-y-4">
            {loaded &&
              trips.map((trip) => (
                <BusCard
                  key={trip.id}
                  trip={trip}
                  date={tab === "return" ? returnDate : date}
                  from={tab === "return" ? to : from}
                  to={tab === "return" ? from : to}
                />
              ))}
          </div>
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-[85%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h3 className="font-bold text-ink">{t("search.results.filters")}</h3>
              <button
                onClick={() => setFiltersOpen(false)}
                aria-label="Close"
                className="rounded-full p-1.5 text-ink-soft transition-colors hover:bg-mist"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
            <div className="border-t border-line p-4">
              <button onClick={() => setFiltersOpen(false)} className="rb-btn-primary w-full">
                {t("search.results.showBuses", { count: trips.length })}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function round5(n: number) {
  return Math.ceil(n / 5) * 5;
}