"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TicketIcon, ArrowRightIcon, StarIcon } from "@/components/icons";
import { Skeleton } from "@/components/Skeleton";
import { formatCurrency, formatDate, formatTime } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import type { Booking } from "@/lib/types";

type User = { id: number; name: string; email: string };

export default function BookingsPage() {
  const { t, lang } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[] | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user);
        if (d.user) {
          fetch("/api/bookings")
            .then((r) => r.json())
            .then((d2) => setBookings(d2.bookings ?? []))
            .catch(() => setBookings([]));
        }
      })
      .catch(() => {});
  }, []);

  if (user === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="mt-2 h-4 w-72" />
        <div className="mt-7 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rb-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="ml-auto h-6 w-20 rounded-full" />
                  <Skeleton className="ml-auto h-4 w-16" />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-8 w-32 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white shadow-md">
          <TicketIcon className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-ink">{t("account.notSignedTitle")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t("account.notSignedDesc")}</p>
        <Link href="/login?next=/bookings" className="rb-btn-primary mt-6">{t("auth.login")}</Link>
      </div>
    );
  }

  const isPast = (b: Booking) => b.travelDate < new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-ink">
            <TicketIcon className="h-6 w-6 text-brand" />
            {t("account.myBookings")}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">{t("account.myBookingsDesc")}</p>
        </div>
        <Link href="/" className="rb-btn-primary !px-4 !py-2 text-sm">
          {t("account.bookFirstBus")}
        </Link>
      </div>

      {bookings === null && user ? (
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rb-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="ml-auto h-6 w-20 rounded-full" />
                  <Skeleton className="ml-auto h-4 w-16" />
                </div>
              </div>
              <Skeleton className="mt-4 h-3 w-52" />
            </div>
          ))}
        </div>
      ) : null}

      {bookings && bookings.length === 0 && (
        <div className="rb-card mt-4 p-10 text-center">
          <p className="font-semibold text-ink">{t("account.noBookingsTitle")}</p>
          <p className="mt-1 text-sm text-ink-soft">{t("account.noBookingsDesc")}</p>
          <Link href="/" className="rb-btn-primary mt-5">{t("account.bookFirstBus")}</Link>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {bookings?.map((b) => (
          <div key={b.id} className="rb-card p-6 transition-shadow hover:shadow-lift">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 font-bold text-ink">
                  {b.from}
                  <ArrowRightIcon className="h-4 w-4 text-brand" />
                  {b.to}
                </p>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {formatDate(b.travelDate, lang)} · {formatTime(b.departTime ?? "")} – {formatTime(b.arriveTime ?? "")}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
                  <StarIcon filled className="h-3 w-3 text-gold" /> {b.operatorName}{b.busType ? ` · ${t(`search.results.busTypes.${b.busType}`)}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${isPast(b) ? "bg-mist text-ink-soft" : b.status === "CONFIRMED" ? "bg-emerald-100 text-emerald-700" : b.status === "PENDING" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
                  {isPast(b)
                    ? t("account.completed")
                    : b.status === "PENDING"
                      ? t("account.pending")
                      : b.status === "CANCELLED"
                        ? t("account.cancelled")
                        : b.status}
                </span>
                <span className="text-sm font-extrabold text-brand">{formatCurrency(b.total)}</span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-sm">
              <p className="text-ink-soft">
                {t("account.seats")}: <span className="font-bold text-ink">{b.seats.map((s) => `S${s}`).join(", ")}</span> · {t("account.ref")}:{" "}
                <span className="font-mono font-bold text-ink">{b.id}</span> · {t("account.payment")}: {b.paymentMethod}
              </p>
              <Link href={`/booking/${b.id}`} className="rb-btn-outline !px-3 !py-1.5 text-xs">
                {t("account.viewTicket")}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}