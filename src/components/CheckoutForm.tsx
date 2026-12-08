"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CalendarIcon, ClockIcon, ShieldIcon } from "@/components/icons";
import BookingStepper from "@/components/BookingStepper";
import { Skeleton } from "@/components/Skeleton";
import { dateInput, formatCurrency, formatDate, formatDuration, formatTime } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import PointMap from "@/components/PointMap";
import type { Trip } from "@/lib/types";
import type { AbaPaymentOption } from "@/lib/payments/types";

interface PassengerForm {
  name: string;
  gender: string;
  idNumber: string;
}

type PassengerErrors = Partial<Record<"name" | "gender" | "passport", string>>;

/**
 * PayWay's checkout endpoint is a POST target that renders the hosted payment
 * page. A normal `router.push` would issue a GET (405), so we build and submit
 * a hidden multipart form with the signed fields.
 */
function submitPayWayForm(action: string, fields: Record<string, string>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  form.enctype = "multipart/form-data";
  form.style.display = "none";
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

function PayBadge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex h-7 items-center rounded-md border border-line bg-white px-2 text-[11px] font-bold leading-none shadow-sm ${className}`}
    >
      {children}
    </span>
  );
}

/** Accepted payment methods shown to the customer ("We Accept..." strip). */
function WeAcceptBadges() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <PayBadge className="italic tracking-tight text-[#1a1f71]">VISA</PayBadge>
      <PayBadge>
        <span className="mr-1.5 inline-flex items-center">
          <span className="h-3 w-3 rounded-full bg-[#eb001b]" />
          <span className="-ml-1.5 h-3 w-3 rounded-full bg-[#f79e1b]/90" />
        </span>
        <span className="text-[10px] font-semibold text-ink">Mastercard</span>
      </PayBadge>
      <PayBadge className="text-[#01579b]">ABA Pay</PayBadge>
      <PayBadge className="text-[#c8102e]">KHQR</PayBadge>
    </div>
  );
}

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-brand" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 9.5h19" strokeLinecap="round" />
      <path d="M6 14.5h4" strokeLinecap="round" />
    </svg>
  );
}

function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-brand" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.2" />
      <rect x="14" y="3" width="7" height="7" rx="1.2" />
      <rect x="3" y="14" width="7" height="7" rx="1.2" />
      <path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M20 20v.01" strokeLinecap="round" />
    </svg>
  );
}

export default function CheckoutForm() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const tripId = Number(params.get("tripId"));
  const date = params.get("date") ?? dateInput();
  const selectedSeats = (params.get("seats") ?? "").split(",").filter(Boolean).map(Number);
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const chosenBoarding = params.get("boarding") ?? "";
  const chosenDropping = params.get("dropping") ?? "";

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [boarding, setBoarding] = useState("");
  const [dropping, setDropping] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [passengers, setPassengers] = useState<PassengerForm[]>(() =>
    Array.from({ length: Math.max(selectedSeats.length, 1) }, () => ({ name: "", gender: "", idNumber: "" }))
  );
  // Checkout payments go through ABA PayWay (hosted checkout).
  const [paymentOption, setPaymentOption] = useState<AbaPaymentOption>("cards");
  const [formError, setFormError] = useState<string | null>(null);
  const [contactErrors, setContactErrors] = useState<Partial<Record<"email" | "phone", string>>>({});
  const [passengerErrors, setPassengerErrors] = useState<PassengerErrors[]>(() =>
    Array.from({ length: Math.max(selectedSeats.length, 1) }, () => ({}))
  );

  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const nameRefs = useRef<(HTMLInputElement | null)[]>([]);
  const genderRefs = useRef<(HTMLSelectElement | null)[]>([]);
  const passportRefs = useRef<(HTMLInputElement | null)[]>([]);

  const clearContactError = (key: "email" | "phone") =>
    setContactErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const clearPassengerError = (i: number, key: keyof PassengerErrors) =>
    setPassengerErrors((prev) => {
      if (!prev[i]?.[key]) return prev;
      const next = prev.map((e) => ({ ...e }));
      delete next[i][key];
      return next;
    });

  const setPassenger = (i: number, field: keyof PassengerForm, value: string) =>
    setPassengers((prev) => prev.map((p, idx) => (idx === i ? { ...p, [field]: value } : p)));

  const fieldCls = (invalid?: string) =>
    `rb-input ${invalid ? "!border-red-400 focus:!shadow-[0_0_0_3px_#fecaca]" : ""}`;

  useEffect(() => {
    if (!tripId) return;
    fetch(`/api/trips/${tripId}?date=${date}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load trip");
        return d;
      })
      .then((d) => {
        setTrip(d.trip);
        const bp = chosenBoarding && d.trip.boardingPoints.includes(chosenBoarding) ? chosenBoarding : d.trip.boardingPoints[0] ?? "";
        const dp = chosenDropping && d.trip.droppingPoints.includes(chosenDropping) ? chosenDropping : d.trip.droppingPoints[0] ?? "";
        setBoarding(bp);
        setDropping(dp);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) setEmail(d.user.email);
      })
      .catch(() => {});
  }, [tripId, date, chosenBoarding, chosenDropping]);

  const fare = useMemo(
    () => (trip ? Math.round(trip.price * selectedSeats.length * 100) / 100 : 0),
    [trip, selectedSeats.length]
  );
  const international = !!trip?.international;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <Skeleton className="h-6 w-56" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-5">
            {[0, 1].map((i) => (
              <div key={i} className="rb-card p-7">
                <Skeleton className="h-4 w-32" />
                <div className="mt-5 space-y-4">
                  {[0, 1, 2, 3].map((j) => (
                    <div key={j} className="grid gap-2 sm:grid-cols-2">
                      <Skeleton className="h-10 rounded-lg" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-5">
            <div className="rb-card sticky top-28 p-7">
              <Skeleton className="h-4 w-24" />
              <div className="mt-5 space-y-3">
                {[0, 1, 2, 3].map((j) => (
                  <div key={j} className="flex items-center justify-between">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                ))}
              </div>
              <Skeleton className="mt-6 h-12 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <p className="font-semibold text-red-600">{error ?? t("common.goBack")}</p>
        <button onClick={() => router.back()} className="mt-4 rb-btn-outline">{t("common.goBack")}</button>
      </div>
    );
  }

  function validate(): boolean {
    const ce: Partial<Record<"email" | "phone", string>> = {};
    if (!email.trim()) ce.email = t("checkout.errors.fillDetails");
    else if (!/@/.test(email)) ce.email = t("checkout.errors.validEmail");
    if (!phone.trim()) ce.phone = t("checkout.errors.phone");

    const pe = passengers.map((p) => {
      const e: PassengerErrors = {};
      if (!p.name.trim()) e.name = t("checkout.errors.name");
      if (!p.gender) e.gender = t("checkout.errors.gender");
      if (international && !p.idNumber.trim()) e.passport = t("checkout.errors.passport");
      return e;
    });

    setContactErrors(ce);
    setPassengerErrors(pe);

    if (ce.email) {
      emailRef.current?.focus();
      return false;
    }
    if (ce.phone) {
      phoneRef.current?.focus();
      return false;
    }
    for (let i = 0; i < pe.length; i++) {
      if (pe[i].name) {
        nameRefs.current[i]?.focus();
        return false;
      }
      if (pe[i].gender) {
        genderRefs.current[i]?.focus();
        return false;
      }
      if (pe[i].passport) {
        passportRefs.current[i]?.focus();
        return false;
      }
    }
    return true;
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!trip) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: trip.id,
          travelDate: date,
          passengerName: passengers[0].name.trim(),
          passengerEmail: email.trim(),
          passengerPhone: phone.trim(),
          passengerGender: passengers[0].gender || null,
          passengerIdNumber: passengers[0].idNumber.trim() || null,
          passengers: passengers.map((p) => ({
            name: p.name.trim(),
            gender: p.gender,
            idNumber: p.idNumber.trim() || null,
          })),
          boardingPoint: boarding,
          droppingPoint: dropping,
          seats: selectedSeats,
          paymentMethod: "ABA",
          paymentOption,
        }),
      });
      let data: {
        booking?: { id: string };
        payment?: { checkoutUrl?: string | null; fields?: Record<string, string>; demo?: boolean };
        error?: string;
      };
      try {
        data = (await res.json()) as typeof data;
      } catch {
        throw new Error(t("checkout.errors.generic"));
      }
      if (!res.ok) {
        if (/seats were just booked/.test(String(data.error ?? ""))) {
          throw new Error(t("checkout.errors.seatsTaken"));
        }
        throw new Error(data.error || t("checkout.errors.generic"));
      }
      // Sandbox credentials not configured yet: keep the booking pending and
      // let the customer simulate the payment on the booking page.
      if (data.payment?.demo) {
        router.push(`/booking/${data.booking?.id}?success=1&demo=1`);
        return;
      }
      // ABA PayWay: POST the signed fields to the hosted checkout endpoint.
      if (data.payment?.checkoutUrl && data.payment.fields) {
        submitPayWayForm(data.payment.checkoutUrl, data.payment.fields);
        return;
      }
      if (data.payment?.checkoutUrl) {
        router.push(data.payment.checkoutUrl);
        return;
      }
      if (!data.booking?.id) {
        throw new Error(t("checkout.errors.generic"));
      }
      router.push(`/booking/${data.booking.id}?success=1`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t("checkout.errors.generic"));
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 pb-28 lg:pb-10">
      <BookingStepper step="details" />

      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">{t("checkout.title")}</h1>
          <p className="mt-0.5 text-sm text-ink-soft">
            {from || trip.from} → {to || trip.to} · {formatDate(date, lang)}
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <Link
            href={`/book/${trip.id}?date=${date}${from ? `&from=${encodeURIComponent(from)}` : ""}${to ? `&to=${encodeURIComponent(to)}` : ""}`}
            className="rb-btn-outline !px-3 !py-1.5"
          >
            {t("checkout.backToSeats")}
          </Link>
          <Link href="/" className="rb-btn-royal !px-3 !py-1.5">
            {t("checkout.modifySearch")}
          </Link>
        </div>
      </div>

      <form onSubmit={pay} className="mt-6 grid gap-6 lg:grid-cols-[1fr_370px]">
        <div className="space-y-6">
          {/* Passenger */}
          <section className="rb-card p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2.5 font-bold text-ink">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">1</span>
              {t("checkout.passengerDetails")}
            </h2>

            {/* Booking contact */}
            <div className="rounded-xl border border-line bg-mist/40 p-4">
              <p className="mb-3 text-sm font-bold text-ink">{t("checkout.contactDetails")}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="rb-label" htmlFor="email">{t("checkout.email")}</label>
                  <input id="email" className={fieldCls(contactErrors.email)} aria-invalid={!!contactErrors.email} ref={emailRef} type="email" value={email} onChange={(e) => { setEmail(e.target.value); clearContactError("email"); }} placeholder="you@example.com" />
                  {contactErrors.email && <p className="mt-1 text-xs font-medium text-red-600">{contactErrors.email}</p>}
                </div>
                <div>
                  <label className="rb-label" htmlFor="phone">{t("checkout.mobile")}</label>
                  <input id="phone" className={fieldCls(contactErrors.phone)} aria-invalid={!!contactErrors.phone} ref={phoneRef} value={phone} onChange={(e) => { setPhone(e.target.value); clearContactError("phone"); }} placeholder={t("checkout.mobilePlaceholder")} inputMode="tel" />
                  {contactErrors.phone && <p className="mt-1 text-xs font-medium text-red-600">{contactErrors.phone}</p>}
                </div>
              </div>
            </div>

            {/* One form per selected seat */}
            <div className="mt-5 space-y-4">
              {Array.from({ length: Math.max(selectedSeats.length, 1) }).map((_, i) => {
                const seatNo = selectedSeats[i] ?? i + 1;
                const pe = passengerErrors[i] ?? {};
                return (
                  <div key={i} className="rounded-xl border border-line p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="font-bold text-ink">{t("checkout.passengerLabel")} {i + 1}</p>
                      <span className="rounded-full bg-mist px-2.5 py-1 text-xs font-semibold text-ink-soft">S{seatNo}</span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="rb-label" htmlFor={`p-${i}-name`}>{t("checkout.fullName")}</label>
                        <input
                          id={`p-${i}-name`}
                          ref={(el) => { nameRefs.current[i] = el; }}
                          className={fieldCls(pe.name)}
                          aria-invalid={!!pe.name}
                          value={passengers[i].name}
                          onChange={(e) => { setPassenger(i, "name", e.target.value); clearPassengerError(i, "name"); }}
                          placeholder={t("checkout.asPerId")}
                        />
                        {pe.name && <p className="mt-1 text-xs font-medium text-red-600">{pe.name}</p>}
                      </div>
                      <div>
                        <label className="rb-label" htmlFor={`p-${i}-gender`}>{t("checkout.gender")} *</label>
                        <select
                          id={`p-${i}-gender`}
                          ref={(el) => { genderRefs.current[i] = el; }}
                          className={fieldCls(pe.gender)}
                          aria-invalid={!!pe.gender}
                          value={passengers[i].gender}
                          onChange={(e) => { setPassenger(i, "gender", e.target.value); clearPassengerError(i, "gender"); }}
                        >
                          <option value="" disabled>{t("checkout.selectGender")}</option>
                          <option value="Male">{t("checkout.male")}</option>
                          <option value="Female">{t("checkout.female")}</option>
                          <option value="Other">{t("checkout.other")}</option>
                        </select>
                        {pe.gender && <p className="mt-1 text-xs font-medium text-red-600">{pe.gender}</p>}
                      </div>
                      {international && (
                        <div className="sm:col-span-2">
                          <label className="rb-label" htmlFor={`p-${i}-passport`}>
                            {t("checkout.passportNumber")}
                          </label>
                          <input
                            id={`p-${i}-passport`}
                            ref={(el) => { passportRefs.current[i] = el; }}
                            className={fieldCls(pe.passport)}
                            aria-invalid={!!pe.passport}
                            value={passengers[i].idNumber}
                            onChange={(e) => { setPassenger(i, "idNumber", e.target.value); clearPassengerError(i, "passport"); }}
                            placeholder={t("checkout.passportPlaceholder")}
                          />
                          {pe.passport && <p className="mt-1 text-xs font-medium text-red-600">{pe.passport}</p>}
                          <p className="mt-1 text-xs text-ink-soft">{t("checkout.crossBorderNote")}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Boarding & dropping */}
          <section className="rb-card p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2.5 font-bold text-ink">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">2</span>
              {t("checkout.boardingDropping")}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="rb-label">{t("checkout.boardingPoint")}</label>
                <select className="rb-input" value={boarding} onChange={(e) => setBoarding(e.target.value)}>
                  {trip.boardingPoints.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {boarding && (
                  <div className="mt-3">
                    <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t("checkout.map")}</p>
                    <PointMap label={`${boarding}, ${trip.from}`} />
                  </div>
                )}
              </div>
              <div>
                <label className="rb-label">{t("checkout.droppingPoint")}</label>
                <select className="rb-input" value={dropping} onChange={(e) => setDropping(e.target.value)}>
                  {trip.droppingPoints.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {dropping && (
                  <div className="mt-3">
                    <p className="mb-1.5 text-xs font-semibold text-ink-soft">{t("checkout.map")}</p>
                    <PointMap label={`${dropping}, ${trip.to}`} />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Payment method */}
          <section className="rb-card p-5 sm:p-6">
            <h2 className="mb-1 flex items-center gap-2.5 font-bold text-ink">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">3</span>
              {t("checkout.payment")}
            </h2>
            <p className="mb-4 text-xs text-ink-soft">{t("checkout.paymentNote")}</p>

            <div role="radiogroup" aria-label={t("checkout.payment")} className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  { value: "cards" as const, title: t("checkout.methodCard"), desc: t("checkout.methodCardDesc") },
                  { value: "abapay_khqr" as const, title: t("checkout.methodAba"), desc: t("checkout.methodAbaDesc") },
                ] satisfies { value: AbaPaymentOption; title: string; desc: string }[]
              ).map((method) => {
                const active = paymentOption === method.value;
                return (
                  <label
                    key={method.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      active
                        ? "border-brand bg-brand-soft/70 shadow-[0_0_0_3px_var(--color-brand-soft)]"
                        : "border-line hover:border-brand/50 hover:bg-mist/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentOption"
                      value={method.value}
                      checked={active}
                      onChange={() => setPaymentOption(method.value)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-bold text-ink">
                        {method.value === "cards" ? <CardIcon /> : <QrIcon />}
                        {method.title}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-ink-soft">{method.desc}</span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-line bg-mist/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t("checkout.weAccept")}</p>
              <div className="mt-2">
                <WeAcceptBadges />
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-soft">
                <ShieldIcon className="h-3.5 w-3.5 text-emerald-600" />
                {t("checkout.secureNote")}
              </p>
            </div>
          </section>
        </div>

        {/* Summary */}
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
                    <p className="text-base font-bold text-ink">{formatTime(trip.departTime)}</p>
                    <p className="text-xs text-ink-soft">{trip.from}</p>
                  </div>
                  <div className="text-center text-xs text-ink-soft">
                    <span className="flex items-center gap-1"><ClockIcon className="w-3.5 h-3.5" />{formatDuration(trip.durationMin)}</span>
                  </div>
                  <div>
                    <p className="text-base font-bold text-ink">{formatTime(trip.arriveTime)}</p>
                    <p className="text-xs text-ink-soft">{trip.to}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-ink-soft">
                <CalendarIcon className="w-4 h-4 text-brand" />{formatDate(date, lang)}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="rounded-lg bg-mist px-2 py-1.5">
                  <span className="block font-bold text-ink">{t("checkout.pickup")}</span> {boarding}
                </span>
                <span className="rounded-lg bg-mist px-2 py-1.5">
                  <span className="block font-bold text-ink">{t("checkout.drop")}</span> {dropping}
                </span>
              </div>

              <div className="space-y-1.5 border-t border-line pt-3">
                <div className="flex justify-between text-ink-soft">
                  <span>{t("checkout.seatsLabel", { count: selectedSeats.length })}</span>
                  <span className="font-semibold text-ink">{selectedSeats.length ? selectedSeats.map((s) => `S${s}`).join(", ") : "—"}</span>
                </div>
                <div className="flex justify-between text-ink-soft">
                  <span>{t("checkout.payment")}</span>
                  <span className="font-semibold text-ink">
                    {paymentOption === "cards" ? t("checkout.methodCard") : t("checkout.methodAba")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t("checkout.baseFare")}</span>
                  <span>{formatCurrency(fare)}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold text-ink">
                  <span>{t("checkout.total")}</span>
                  <span className="text-brand">{formatCurrency(fare)}</span>
                </div>
              </div>
            </div>
            <div className="border-t border-line p-4">
              {formError && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{formError}</p>}
              <p className="mb-3 rounded-lg bg-mist px-3 py-2 text-xs text-ink-soft">{t("checkout.abaNotice")}</p>
              <button type="submit" disabled={submitting} className="rb-btn-primary w-full">
                {submitting ? t("checkout.processing") : t("checkout.payAndConfirm")}
              </button>
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-ink-soft">
                <ShieldIcon className="h-3.5 w-3.5 text-emerald-600" />
                {t("checkout.secureNote")}
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}