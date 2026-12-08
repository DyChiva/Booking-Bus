import { NextRequest, NextResponse } from "next/server";
import { confirmBooking, ensureSeeded, getBookingByReference, logPayment } from "@/lib/db";
import { abaConfigured } from "@/lib/payments/config";
import { verifyAbaCallback } from "@/lib/payments/aba";

/**
 * ABA PayWay pushback endpoint. PayWay POSTs the transaction result here
 * (signed with the X-PayWay-Hmac-Sha512 header) once the customer finishes
 * paying on the hosted checkout page.
 */
export async function POST(request: NextRequest) {
  ensureSeeded();

  if (!abaConfigured()) {
    return NextResponse.json({ ok: false, error: "ABA not configured" }, { status: 501 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  const signature = request.headers.get("x-payway-hmac-sha512") ?? "";
  if (!verifyAbaCallback(body, signature)) {
    return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 401 });
  }

  const tranId = String(body.tran_id ?? "");
  const status = String(body.status ?? "");
  const paid = status === "0";

  const booking = getBookingByReference(tranId);
  if (!booking) {
    return NextResponse.json({ ok: false, error: "Booking not found" }, { status: 404 });
  }

  logPayment({
    bookingId: booking.id,
    provider: "ABA",
    reference: tranId,
    status: paid ? "SUCCESS" : "FAILED",
    request: JSON.stringify(body),
  });

  if (paid && booking.status === "PENDING") {
    confirmBooking(
      booking.id,
      typeof body.payer_account === "string" ? body.payer_account : null
    );
  }

  return NextResponse.json({ ok: true });
}