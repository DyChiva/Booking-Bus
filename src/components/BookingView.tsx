"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BookingStepper from "@/components/BookingStepper";
import { CheckIcon, PrinterIcon, DownloadIcon, ArrowRightIcon } from "@/components/icons";
import { formatCurrency, formatDate, formatDuration, formatTime } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import type { Booking } from "@/lib/types";

function BookingContent({ id }: { id: string }) {
  const { t, lang } = useI18n();
  const params = useSearchParams();
  const success = params.get("success") === "1";
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/bookings/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Booking not found");
        return d;
      })
      .then((d) => setBooking(d.booking))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="font-semibold text-red-600">{error}</p>
        <Link href="/" className="mt-4 inline-block rb-btn-outline">{t("booking.backHome")}</Link>
      </div>
    );
  }

  if (!booking) {
    return <div className="px-4 py-20 text-center text-ink-soft">{t("booking.loader")}</div>;
  }

  const seats = booking.seats;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BookingStepper step="confirmed" />

      {success && (
        <div className="mt-8 mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
            <CheckIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-emerald-800">{t("booking.confirmedTitle")}</p>
            <p className="text-xs text-emerald-700">{t("booking.confirmedBody", { email: booking.passengerEmail })}</p>
          </div>
        </div>
      )}

      <div className="rb-card overflow-hidden">
        <div className="border-b border-line bg-mist px-6 py-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-ink-soft">{t("booking.reference")}</p>
              <p className="mt-0.5 text-2xl font-extrabold tracking-widest text-ink">{booking.id}</p>
            </div>
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">{booking.status}</span>
          </div>
        </div>

        <div className="p-6">
          {/* Route */}
          <div className="flex items-center gap-4">
            <div>
              <p className="text-xl font-bold text-ink">{formatTime(booking.departTime ?? "")}</p>
              <p className="text-sm text-ink-soft">{booking.from}</p>
            </div>
            <div className="flex-1 text-center text-xs text-ink-soft">
              <span>{booking.durationMin ? formatDuration(booking.durationMin) : ""}</span>
              <div className="relative my-1 h-0.5 w-full rounded bg-line">
                <ArrowRightIcon className="absolute left-1/2 -top-2.5 h-4 w-4 -translate-x-1/2 text-brand" />
              </div>
              <span>{t("search.results.direct")}</span>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold text-ink">{formatTime(booking.arriveTime ?? "")}</p>
              <p className="text-sm text-ink-soft">{booking.to}</p>
            </div>
          </div>

          <p className="mt-2 text-sm text-ink-soft">
            {formatDate(booking.travelDate, lang)} · {booking.operatorName}{booking.busType ? ` · ${t(`search.results.busTypes.${booking.busType}`)}` : ""}
          </p>

          {/* Details grid */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-mist p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t("booking.passenger")}</p>
              <p className="mt-1 font-semibold text-ink">{booking.passengerName}</p>
              <p className="text-sm text-ink-soft">{booking.passengerEmail}</p>
              <p className="text-sm text-ink-soft">{booking.passengerPhone}</p>
            </div>
            <div className="rounded-xl bg-mist p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t("booking.boarding")}</p>
              <p className="mt-1 font-semibold text-ink">{booking.boardingPoint}</p>
              <p className="text-xs text-ink-soft">{t("booking.pickupBefore")}</p>
              <p className="mt-2 text-xs font-bold uppercase tracking-wide text-ink-soft">{t("booking.dropping")}</p>
              <p className="text-sm font-medium text-ink">{booking.droppingPoint}</p>
            </div>
          </div>

          {/* Ticket body with dashed split */}
          <div className="relative mt-6 flex flex-col border-t-2 border-dashed border-line sm:flex-row">
            <span className="absolute -left-6 top-0 h-3 w-3 -translate-y-1/2 rounded-full border border-line bg-canvas" />
            <span className="absolute -right-6 top-0 hidden h-3 w-3 -translate-y-1/2 rounded-full border border-line bg-canvas sm:block" />

            <div className="flex-1 px-1 py-4 sm:border-r sm:border-dashed sm:border-line">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t("booking.seats")}</p>
              <p className="mt-1 text-xl font-extrabold text-brand">
                {seats.map((s) => `S${s}`).join(" · ")}
              </p>
              <p className="mt-2 text-xs text-ink-soft">{t("booking.payment")}: {booking.paymentMethod}</p>
            </div>
            <div className="flex flex-1 flex-col items-start px-1 py-4 sm:items-end">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t("booking.fareSummary")}</p>
              <div className="mt-1 w-full space-y-1 text-sm">
                <div className="flex justify-between text-ink-soft">
                  <span>{booking.seatCount > 1 ? t("booking.baseMany", { count: booking.seatCount }) : t("booking.baseOne")}</span>
                  <span>{formatCurrency(booking.baseFare)}</span>
                </div>
                <div className="flex justify-between text-ink-soft">
                  <span>{t("booking.taxesFees")}</span>
                  <span>{formatCurrency(booking.taxes)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-ink">
                  <span>{t("booking.total")}</span>
                  <span className="text-brand">{formatCurrency(booking.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Mock QR */}
          <div className="mt-4 flex items-center gap-4 rounded-xl border border-line p-4">
            <div className="grid h-16 w-16 shrink-0 grid-cols-4 gap-0.5">
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className={i % 3 === 0 || i % 5 === 0 ? "bg-ink" : "bg-transparent"} />
              ))}
            </div>
            <div className="text-xs text-ink-soft">
              <p className="font-semibold text-ink">{t("booking.mTicket")}</p>
              <p className="mt-0.5">{t("booking.mTicketDesc")}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-line px-6 py-4">
          <button onClick={() => window.print()} className="rb-btn-outline text-sm">
            <PrinterIcon className="h-4 w-4" /> {t("booking.print")}
          </button>
          <Link href={`/api/bookings/${id}`} className="rb-btn-outline text-sm" target="_blank">
            <DownloadIcon className="h-4 w-4" /> {t("booking.viewJson")}
          </Link>
          <Link href="/account" className="rb-btn-primary text-sm">{t("booking.goToMyBookings")}</Link>
        </div>
      </div>
    </div>
  );
}

export default function BookingView({ id }: { id: string }) {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-canvas">
      <Suspense fallback={<div className="px-4 py-20 text-center text-ink-soft">{t("common.loading")}</div>}>
        <BookingContent id={id} />
      </Suspense>
    </div>
  );
}