"use client";

import { type ComponentType } from "react";
import Link from "next/link";
import {
  StarIcon,
  WifiIcon,
  PlugIcon,
  RestroomIcon,
  SeatIcon,
  WaterIcon,
  BlanketIcon,
  ScreenIcon,
  SnowIcon,
} from "@/components/icons";
import { formatCurrency, formatDuration, formatTime } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import type { Trip } from "@/lib/types";

interface Props {
  trip: Trip;
  date: string;
  from: string;
  to: string;
}

const AMENITY_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Wifi: WifiIcon,
  "USB Charging": PlugIcon,
  Restroom: RestroomIcon,
  "Reclining Seats": SeatIcon,
  Blanket: BlanketIcon,
  Water: WaterIcon,
  Entertainment: ScreenIcon,
  "Personal Entertainment": ScreenIcon,
  AC: SnowIcon,
};

export default function BusCard({ trip, date, from, to }: Props) {
  const { t } = useI18n();
  const href = `/book/${trip.id}?date=${date}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const lowSeats = trip.seatsAvailable <= 6;

  return (
    <div className="rb-card flex flex-col gap-7 p-7 transition-all hover:-translate-y-0.5 hover:shadow-lift lg:flex-row lg:items-center">
      {/* Operator */}
      <div className="flex min-w-[210px] flex-col">
        <div className="flex items-center gap-3.5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
            {trip.operatorName.charAt(0)}
          </span>
          <div>
            <span className="block text-lg font-extrabold leading-tight text-ink">{trip.operatorName}</span>
            <span className="mt-1 inline-flex items-center gap-1 rounded bg-gold-soft px-2 py-0.5 text-sm font-semibold text-[#8a6106]">
              <StarIcon filled className="h-3.5 w-3.5" /> {trip.operatorRating.toFixed(1)}
            </span>
          </div>
        </div>
        <span className="mt-4 w-fit rounded-full border border-brand/20 bg-mist px-3 py-1 text-xs font-bold text-brand">
          {t(`search.results.busTypes.${trip.busType}`)}
        </span>
        <span
          className={`mt-1 w-fit rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
            trip.isAc ? "border-royal/20 bg-mist text-royal" : "border-line bg-mist text-ink-soft"
          }`}
        >
          {trip.isAc ? t("search.results.acBus") : t("search.results.nonAcBus")}
        </span>
      </div>

      {/* Times */}
      <div className="flex flex-1 items-center gap-4 lg:gap-8">
        <div className="w-28 text-center sm:w-32">
          <p className="text-2xl font-extrabold text-ink">{formatTime(trip.departTime)}</p>
          <p className="mt-1 truncate text-sm text-ink-soft">{trip.from}</p>
          <p className="mt-0.5 hidden truncate text-xs text-ink-soft/80 sm:block">
            {trip.boardingPoints[0] ?? ""}
          </p>
        </div>
        <div className="flex flex-1 flex-col items-center px-1">
          <span className="text-sm font-semibold text-ink-soft">{formatDuration(trip.durationMin)}</span>
          <span className="relative my-1.5 h-0.5 w-full max-w-[170px] rounded bg-line">
            <span className="absolute -top-[3px] left-0 h-2 w-2 rounded-full bg-brand" />
            <span className="absolute -top-[3px] right-0 h-2 w-2 rounded-full bg-brand" />
          </span>
          <span className="text-xs text-ink-soft">{t("search.results.direct")}</span>
        </div>
        <div className="w-28 text-center sm:w-32">
          <p className="text-2xl font-extrabold text-ink">{formatTime(trip.arriveTime)}</p>
          <p className="mt-1 truncate text-sm text-ink-soft">{trip.to}</p>
          <p className="mt-0.5 hidden truncate text-xs text-ink-soft/80 sm:block">
            {trip.droppingPoints[0] ?? ""}
          </p>
        </div>
      </div>

      {/* Amenities */}
      <div className="hidden w-44 gap-x-4 gap-y-2.5 lg:grid lg:grid-cols-2">
        {trip.amenities.slice(0, 6).map((a) => {
          const Icon = AMENITY_ICONS[a] ?? WifiIcon;
          return (
            <span key={a} title={a} className="flex items-center gap-1.5 text-sm text-ink-soft">
              <Icon className="h-4 w-4 text-brand" />
            </span>
          );
        })}
      </div>

      {/* Price + CTA */}
      <div className="flex items-center justify-between gap-4 border-t border-line pt-5 lg:w-52 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
        <div className="text-left lg:text-right">
          <p className="text-2xl font-extrabold text-brand">
            {t("search.results.fromPrice", { price: formatCurrency(trip.price) })}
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