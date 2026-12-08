"use client";

import Link from "next/link";
import { formatCurrency, formatDuration, formatTime } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import type { Trip } from "@/lib/types";

interface Props {
  trip: Trip;
  date: string;
  from: string;
  to: string;
}

export default function BusCard({ trip, date, from, to }: Props) {
  const { t } = useI18n();
  const href = `/book/${trip.id}?date=${date}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const lowSeats = trip.seatsAvailable <= 6;

  return (
    <div className="rb-card flex flex-col gap-5 p-5 transition-all hover:-translate-y-0.5 hover:shadow-lift md:flex-row md:items-center md:gap-6 md:p-7">
      {/* Operator */}
      <div className="flex min-w-0 items-center gap-3 md:w-44 md:shrink-0">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
          {trip.operatorName.charAt(0)}
        </span>
        <p className="truncate text-base font-extrabold text-ink">{trip.operatorName}</p>
      </div>

      {/* Times */}
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="w-20 text-center sm:w-24">
          <p className="text-lg font-extrabold text-ink">{formatTime(trip.departTime)}</p>
          <p className="mt-1 truncate text-sm text-ink-soft">{trip.from}</p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-center px-1">
          <span className="text-sm font-semibold text-ink-soft">{formatDuration(trip.durationMin)}</span>
          <span className="relative my-1.5 h-0.5 w-full max-w-[140px] rounded bg-line">
            <span className="absolute -top-[3px] left-0 h-2 w-2 rounded-full bg-brand" />
            <span className="absolute -top-[3px] right-0 h-2 w-2 rounded-full bg-brand" />
          </span>
          <span className="text-xs text-ink-soft">{t("search.results.direct")}</span>
        </div>
        <div className="w-20 text-center sm:w-24">
          <p className="text-lg font-extrabold text-ink">{formatTime(trip.arriveTime)}</p>
          <p className="mt-1 truncate text-sm text-ink-soft">{trip.to}</p>
        </div>
      </div>

      {/* Price + CTA */}
      <div className="flex items-center justify-between gap-4 border-t border-line pt-4 md:w-52 md:flex-col md:items-end md:border-t-0 md:pt-0">
        <div className="text-left md:text-right">
          <p className="text-xl font-extrabold text-[#b45309]">
            {formatCurrency(trip.price)}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            <span className={lowSeats ? "font-semibold text-red-600" : "font-medium text-emerald-600"}>
              {lowSeats
                ? t("search.results.seatsLow", { count: trip.seatsAvailable })
                : t("search.results.seatsLeft", { count: trip.seatsAvailable })}
            </span>
          </p>
        </div>
        <Link href={href} className="rb-btn-primary text-base">
          {t("search.results.selectSeats")}
        </Link>
      </div>
    </div>
  );
}