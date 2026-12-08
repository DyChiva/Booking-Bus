import { NextRequest } from "next/server";
import { confirmBooking, ensureSeeded, getBooking, logPayment } from "@/lib/db";
import { barayConfigured } from "@/lib/payments/config";
import { BarayError, verifyBarayWebhook } from "@/lib/payments/baray";

/**
 * Baray webhook endpoint. When a customer finishes paying on pay.baray.io,
 * Baray POSTs `{ encrypted_order_id, bank }` here. The order id is our
 * booking id AES-256-CBC encrypted with our secret key. Confirming the
 * booking only happens once the money has actually been received.
 *
 * Register this URL as the `webhook_callback_url` for the API key.
 */
export async function POST(request: NextRequest) {
  ensureSeeded();

  if (!barayConfigured()) {
    return new Response("Baray not configured", { status: 501 });
  }

  const body = (await request.json().catch(() => null)) as {
    encrypted_order_id?: unknown;
    bank?: unknown;
  } | null;
  if (!body) {
    return new Response("Invalid body", { status: 400 });
  }

  let verified;
  try {
    verified = verifyBarayWebhook(body);
  } catch (err) {
    if (err instanceof BarayError) {
      return new Response(err.message, { status: 400 });
    }
    return new Response("Invalid payload", { status: 400 });
  }

  const booking = getBooking(verified.orderId);
  if (!booking) {
    return new Response("Booking not found", { status: 404 });
  }

  logPayment({
    bookingId: booking.id,
    provider: "Baray",
    reference: verified.orderId,
    status: "SUCCESS",
    request: JSON.stringify(body),
  });

  if (booking.status === "PENDING") {
    confirmBooking(booking.id, verified.bank ?? null);
  }

  return new Response("OK", { status: 200 });
}