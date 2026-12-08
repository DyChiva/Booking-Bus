"use client";

import { type ComponentType } from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import SeatMap from "@/components/SeatMap";
import BookingStepper from "@/components/BookingStepper";
import { Skeleton } from "@/components/Skeleton";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ClockIcon,
  WifiIcon,
  PlugIcon,
  RestroomIcon,
  SeatIcon,
  WaterIcon,
  BlanketIcon,
  ScreenIcon,
  SnowIcon,
} from "@/components/icons";
import { dateInput, formatCurrency, formatDate, formatDuration, formatTime } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import type { SeatInfo, Trip } from "@/lib/types";

const MAX_SEATS = 6;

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

export default function SeatPicker({ tripId }: { tripId: number }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const date = params.get("date") ?? dateInput();
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const [trip, setTrip] = useState<Trip | null>(null);
  const [seats, setSeats] = useState<SeatInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    fetch(`/api/trips/${tripId}?date=${date}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load trip");
        return d;
      })
      .then((d) => {
        setTrip(d.trip);
        setSeats(d.seats);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [tripId, date]);

  const booked = useMemo(() => new Set(seats.filter((s) => s.booked).map((s) => s.number)), [seats]);

  function toggleSeat(seat: number) {
    setSelected((prev) => {
      if (prev.includes(seat)) return prev.filter((s) => s !== seat);
      if (prev.length >= MAX_SEATS) return prev;
      return [...prev, seat].sort((a, b) => a - b);
    });
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <Skeleton className="h-5 w-64" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <div className="rb-card p-7">
            <div className="mx-auto w-fit rounded-xl bg-mist px-8 py-4">
              <Skeleton className="h-5 w-56" />
            </div>
            <div className="mx-auto mt-6 grid max-w-sm grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((r) => (
                <div key={r} className="grid grid-cols-2 gap-2">
                  {[0, 1].map((s) => (
                    <Skeleton key={s} className="h-12 rounded-lg" />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <p className="font-semibold text-red-600">{error ?? t("seats.tripNotFound")}</p>
        <button onClick={() => router.back()} className="mt-4 rb-btn-outline">{t("common.goBack")}</button>
      </div>
    );
  }

  const fare = Math.round(trip.price * selected.length * 100) / 100;

  function proceed() {
    if (!trip || selected.length === 0) return;
    const q = new URLSearchParams({ tripId: String(trip.id), date, seats: selected.join(",") });
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    router.push(`/checkout?${q.toString()}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 pb-32 lg:pb-10">
      <BookingStepper step="seats" />

      <div className="mt-8">
        <Link
          href={`/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft transition-colors hover:text-brand"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          {t("seats.backToSearch")}
        </Link>
        <h1 className="mt-2 text-xl font-bold text-ink">{t("seats.title")}</h1>
        <p className="mt-0.5 text-sm text-ink-soft">
          {from} → {to} · {formatDate(date, lang)}
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_370px]">
        <SeatMap totalSeats={trip.totalSeats} booked={booked} selected={selected} onToggle={toggleSeat} busType={trip.busType} />

        <aside className="h-fit lg:sticky lg:top-28">
          <div className="rb-card overflow-hidden">
            <div className="border-b border-line bg-mist px-5 py-3.5">
              <p className="font-bold text-ink">{trip.operatorName}</p>
              <p className="text-xs text-ink-soft">{t(`search.results.busTypes.${trip.busType}`)} · {trip.isAc ? t("search.results.acBus") : t("search.results.nonAcBus")}</p>
            </div>
            <div className="space-y-4 p-6 text-[15px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-lg font-bold text-ink">{formatTime(trip.departTime)}</p>
                    <p className="text-xs text-ink-soft">{trip.from}</p>
                  </div>
                  <div className="text-center text-xs text-ink-soft">
                    <span className="flex items-center gap-1"><ClockIcon className="w-3.5 h-3.5" />{formatDuration(trip.durationMin)}</span>
                    <span className="mt-0.5 block text-[10px]">{t("seats.direct")}</span>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-ink">{formatTime(trip.arriveTime)}</p>
                    <p className="text-xs text-ink-soft">{trip.to}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-ink-soft">
                <CalendarIcon className="w-4 h-4 text-brand" />
                {formatDate(date, lang)}
              </div>

              <div className="border-t border-line pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">{t("seats.amenities")}</p>
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {trip.amenities.map((a) => {
                    const Icon = AMENITY_ICONS[a] ?? WifiIcon;
                    return (
                      <span key={a} className="flex items-center gap-1.5 text-sm text-ink-soft">
                        <Icon className="h-4 w-4 text-brand" />
                        {a}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl bg-mist/70 p-3">
                <div className="flex justify-between text-ink-soft">
                  <span>{t("seats.selectedSeats", { selected: selected.length, max: MAX_SEATS })}</span>
                  <span className="font-semibold text-ink">
                    {selected.length > 0 ? selected.map((s) => `S${s}`).join(", ") : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>{t("seats.fare")}</span>
                  <span className="font-bold text-brand">{formatCurrency(fare)}</span>
                </div>
              </div>
            </div>
            <div className="hidden border-t border-line p-4 lg:block">
              <button
                onClick={proceed}
                disabled={selected.length === 0}
                className="rb-btn-primary w-full"
              >
                {t("seats.proceed")}
              </button>
              {selected.length === 0 && (
                <p className="mt-2 text-center text-xs text-ink-soft">{t("seats.pickAtLeastOne")}</p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">
              {selected.length > 0 ? selected.map((s) => `S${s}`).join(" · ") : t("seats.pickAtLeastOne")}
            </p>
            <p className="text-xs text-ink-soft">
              {t("seats.selectedSeats", { selected: selected.length, max: MAX_SEATS })} · {formatCurrency(fare)}
            </p>
          </div>
          <button
            onClick={proceed}
            disabled={selected.length === 0}
            className="rb-btn-primary shrink-0 text-sm"
          >
            {t("seats.proceed")}
          </button>
        </div>
      </div>
    </div>
  );
}