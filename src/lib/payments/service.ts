import { confirmBooking, expirePendingBookings, getBooking, markPaymentIntent } from "@/lib/db";
import { barayConfigured, abaConfigured } from "./config";
import { createBarayPayment } from "./baray";
import { createAbaPayment, checkAbaTransaction } from "./aba";
import type { Booking } from "@/lib/types";
import type { AbaPaymentOption, PaymentIntent } from "./types";

export type { PaymentIntent };

export type PollResult =
  | { status: "NOT_FOUND"; demo: boolean; booking: null }
  | { status: "PENDING"; demo: boolean; booking: Booking }
  | { status: "SUCCESS"; demo: boolean; booking: Booking }
  | { status: "FAILED"; demo: boolean; booking: Booking };

/**
 * Creates the booking (PENDING) and, for Baray/ABA, registers a payment
 * intent: a Baray redirect to pay.baray.io for Baray or a signed PayWay
 * checkout for ABA. Card/Wing are simulated and confirmed immediately by the
 * caller. Baray payment is webhook-driven: the booking is confirmed only when
 * Baray's webhook confirms the money arrived.
 */
export async function createPaymentIntent(
  booking: Booking,
  origin: string,
  paymentOption?: AbaPaymentOption
): Promise<PaymentIntent | null> {
  switch (booking.paymentMethod) {
    case "Baray": {
      const intent = await createBarayPayment(booking, origin);
      if (intent.reference) markPaymentIntent(booking.id, intent.reference, intent.expiresAt);
      return intent;
    }
    case "ABA": {
      const intent = createAbaPayment(booking, origin, paymentOption);
      markPaymentIntent(booking.id, booking.id, intent.expiresAt);
      return intent;
    }
    default:
      return null;
  }
}

/**
 * Polls the provider for the booking's payment status and confirms the
 * booking when the money has arrived. Baray has no status endpoint: the
 * webhook is the only confirmation, so Baray bookings stay PENDING here
 * until `confirmBooking` has been called. Returns immediately for bookings
 * that are already confirmed/cancelled. In demo mode (credentials missing)
 * the booking stays PENDING so the UI can simulate the payment explicitly.
 */
export async function pollBookingPayment(bookingId: string): Promise<PollResult> {
  expirePendingBookings();
  const booking = getBooking(bookingId);
  if (!booking) return { status: "NOT_FOUND", demo: false, booking: null };

  if (booking.status === "CONFIRMED") {
    return { status: "SUCCESS", demo: false, booking };
  }
  if (booking.status === "CANCELLED") {
    return { status: "FAILED", demo: false, booking };
  }

  let paid = false;
  let payer: string | undefined;

  if (booking.paymentMethod === "ABA") {
    if (abaConfigured() && booking.paymentReference) {
      const result = await checkAbaTransaction(booking.paymentReference);
      paid = result.paid;
    }
  }

  if (paid) {
    const confirmed = confirmBooking(bookingId, payer);
    if (!confirmed) return { status: "FAILED", demo: false, booking };
    return { status: "SUCCESS", demo: false, booking: confirmed };
  }

  const demo = booking.paymentMethod === "Baray" && !barayConfigured();

  return { status: "PENDING", demo, booking };
}

/**
 * Demo-only helper used when credentials are not configured: marks the
 * booking as paid without contacting any gateway.
 */
export function simulateBookingPayment(bookingId: string): { ok: boolean; booking: Booking | null } {
  const booking = getBooking(bookingId);
  if (!booking) return { ok: false, booking: null };
  if (booking.status !== "PENDING") return { ok: true, booking };

  const real =
    (booking.paymentMethod === "Baray" && barayConfigured()) ||
    (booking.paymentMethod === "ABA" && abaConfigured());
  if (real) return { ok: false, booking };

  return { ok: true, booking: confirmBooking(bookingId) };
}