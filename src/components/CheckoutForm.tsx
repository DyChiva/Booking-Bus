"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CalendarIcon, ClockIcon, ShieldIcon, StarIcon } from "@/components/icons";
import BookingStepper from "@/components/BookingStepper";
import { dateInput, formatCurrency, formatDate, formatDuration, formatTime } from "@/lib/format";
import { useI18n } from "@/components/LanguageProvider";
import type { Trip } from "@/lib/types";

const PAYMENT_METHODS = ["Card", "Wing", "Bakong"] as const;

type FieldError = Partial<Record<"name" | "email" | "phone" | "card", string>>;

export default function CheckoutForm() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const tripId = Number(params.get("tripId"));
  const date = params.get("date") ?? dateInput();
  const selectedSeats = (params.get("seats") ?? "").split(",").filter(Boolean).map(Number);
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [boarding, setBoarding] = useState("");
  const [dropping, setDropping] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]>("Card");
  const [cardNo, setCardNo] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldError>({});

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLInputElement>(null);

  const clearError = (key: keyof FieldError) =>
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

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
        setBoarding(d.trip.boardingPoints[0] ?? "");
        setDropping(d.trip.droppingPoints[0] ?? "");
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) setEmail(d.user.email);
      })
      .catch(() => {});
  }, [tripId, date]);

  const fare = useMemo(
    () => (trip ? Math.round(trip.price * selectedSeats.length * 100) / 100 : 0),
    [trip, selectedSeats.length]
  );
  const taxes = useMemo(() => Math.round(fare * 0.08 * 100) / 100, [fare]);

  if (loading) {
    return <div className="px-4 py-20 text-center text-ink-soft">{t("common.loading")}</div>;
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
    const e: FieldError = {};
    if (!name.trim()) e.name = t("checkout.errors.name");
    if (!email.trim()) e.email = t("checkout.errors.fillDetails");
    else if (!/@/.test(email)) e.email = t("checkout.errors.validEmail");
    if (!phone.trim()) e.phone = t("checkout.errors.phone");
    if (method === "Card") {
      const cardOk =
        cardNo.replace(/\D/g, "").length >= 12 &&
        !!cardName.trim() &&
        !!expiry &&
        /^\d{2}\/\d{2}$/.test(expiry) &&
        cvv.length >= 3;
      if (!cardOk) e.card = t("checkout.errors.cardDetails");
    }
    setErrors(e);
    if (e.name) nameRef.current?.focus();
    else if (e.email) emailRef.current?.focus();
    else if (e.phone) phoneRef.current?.focus();
    else if (e.card) cardRef.current?.focus();
    return Object.keys(e).length === 0;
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
          passengerName: name.trim(),
          passengerEmail: email.trim(),
          passengerPhone: phone.trim(),
          passengerAge: age ? Number(age) : null,
          passengerGender: gender || null,
          passengerIdNumber: idNumber.trim() || null,
          boardingPoint: boarding,
          droppingPoint: dropping,
          seats: selectedSeats,
          paymentMethod: method,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (/seats were just booked/.test(String(data.error ?? ""))) {
          throw new Error(t("checkout.errors.seatsTaken"));
        }
        throw new Error(data.error || t("checkout.errors.generic"));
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="rb-label" htmlFor="name">{t("checkout.fullName")}</label>
                <input id="name" className={fieldCls(errors.name)} aria-invalid={!!errors.name} ref={nameRef} value={name} onChange={(e) => { setName(e.target.value); clearError("name"); }} placeholder={t("checkout.asPerId")} />
                {errors.name && <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>}
              </div>
              <div>
                <label className="rb-label" htmlFor="email">{t("checkout.email")}</label>
                <input id="email" className={fieldCls(errors.email)} aria-invalid={!!errors.email} ref={emailRef} type="email" value={email} onChange={(e) => { setEmail(e.target.value); clearError("email"); }} placeholder="you@example.com" />
                {errors.email && <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>}
              </div>
              <div>
                <label className="rb-label" htmlFor="phone">{t("checkout.mobile")}</label>
                <input id="phone" className={fieldCls(errors.phone)} aria-invalid={!!errors.phone} ref={phoneRef} value={phone} onChange={(e) => { setPhone(e.target.value); clearError("phone"); }} placeholder={t("checkout.mobilePlaceholder")} inputMode="tel" />
                {errors.phone && <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>}
              </div>
              <div>
                <label className="rb-label">{t("checkout.idNumber")}</label>
                <input className="rb-input" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder={t("checkout.preferNot")} />
              </div>
              <div>
                <label className="rb-label">{t("checkout.age")}</label>
                <input className="rb-input" type="number" min="1" max="120" value={age} onChange={(e) => setAge(e.target.value)} />
              </div>
              <div>
                <label className="rb-label">{t("checkout.gender")}</label>
                <select className="rb-input" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="">{t("checkout.preferNot")}</option>
                  <option value="Male">{t("checkout.male")}</option>
                  <option value="Female">{t("checkout.female")}</option>
                  <option value="Other">{t("checkout.other")}</option>
                </select>
              </div>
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
              </div>
              <div>
                <label className="rb-label">{t("checkout.droppingPoint")}</label>
                <select className="rb-input" value={dropping} onChange={(e) => setDropping(e.target.value)}>
                  {trip.droppingPoints.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Payment */}
          <section className="rb-card p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2.5 font-bold text-ink">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">3</span>
              {t("checkout.payment")}
            </h2>
            <div className="flex flex-wrap gap-3">
              {PAYMENT_METHODS.map((m) => (
                <label
                  key={m}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                    method === m ? "border-brand bg-mist text-brand" : "border-line text-ink hover:border-brand/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="method"
                    className="accent-brand"
                    checked={method === m}
                    onChange={() => setMethod(m)}
                  />
                  {m}
                </label>
              ))}
            </div>

            {method === "Card" && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="rb-label" htmlFor="cardNo">{t("checkout.cardNumber")}</label>
                  <input
                    id="cardNo"
                    ref={cardRef}
                    className={fieldCls(errors.card)}
                    aria-invalid={!!errors.card}
                    inputMode="numeric"
                    placeholder="4242 4242 4242 4242"
                    value={cardNo}
                    maxLength={19}
                    onChange={(e) => {
                      setCardNo(
                        e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ")
                      );
                      clearError("card");
                    }}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="rb-label" htmlFor="cardName">{t("checkout.nameOnCard")}</label>
                  <input id="cardName" className={fieldCls(errors.card)} aria-invalid={!!errors.card} placeholder={t("checkout.asOnCard")} value={cardName} onChange={(e) => { setCardName(e.target.value); clearError("card"); }} />
                </div>
                <div>
                  <label className="rb-label" htmlFor="expiry">{t("checkout.expiry")}</label>
                  <input
                    id="expiry"
                    className={fieldCls(errors.card)}
                    aria-invalid={!!errors.card}
                    placeholder="09/29"
                    value={expiry}
                    maxLength={5}
                    onChange={(e) => {
                      let v = e.target.value.replace(/\D/g, "").slice(0, 4);
                      if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2);
                      setExpiry(v);
                      clearError("card");
                    }}
                  />
                </div>
                <div>
                  <label className="rb-label" htmlFor="cvv">{t("checkout.cvv")}</label>
                  <input
                    id="cvv"
                    className={fieldCls(errors.card)}
                    aria-invalid={!!errors.card}
                    type="password"
                    inputMode="numeric"
                    placeholder="***"
                    value={cvv}
                    maxLength={4}
                    onChange={(e) => { setCvv(e.target.value.replace(/\D/g, "")); clearError("card"); }}
                  />
                </div>
                {errors.card && <p className="sm:col-span-2 text-xs font-medium text-red-600">{errors.card}</p>}
              </div>
            )}

            {method === "Wing" && (
              <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                {t("checkout.wingNotice")}
              </div>
            )}

            {method === "Bakong" && (
              <div className="mt-5 rounded-xl bg-mist p-4 text-sm text-royal">
                {t("checkout.bakongNotice")}
              </div>
            )}

            {formError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{formError}</p>}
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
              <div className="flex items-center gap-1 text-ink-soft">
                <StarIcon filled className="text-gold" />
                <span className="font-semibold text-ink">{trip.operatorRating.toFixed(1)}</span>
                <span>({trip.operatorReviews.toLocaleString()})</span>
              </div>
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
                <div className="flex justify-between">
                  <span>{t("checkout.baseFare")}</span>
                  <span>{formatCurrency(fare)}</span>
                </div>
                <div className="flex justify-between text-ink-soft">
                  <span>{t("checkout.fees", { pct: 8 })}</span>
                  <span>{formatCurrency(taxes)}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold text-ink">
                  <span>{t("checkout.total")}</span>
                  <span className="text-brand">{formatCurrency(fare + taxes)}</span>
                </div>
              </div>
            </div>
            <div className="border-t border-line p-4">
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