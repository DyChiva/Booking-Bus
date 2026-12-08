import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, getBooking } from "@/lib/db";
import { pollBookingPayment, simulateBookingPayment } from "@/lib/payments/service";
import { barayConfigured, abaConfigured } from "@/lib/payments/config";

export async function GET(request: NextRequest) {
  ensureSeeded();
  const bookingId = request.nextUrl.searchParams.get("bookingId");
  const simulate = request.nextUrl.searchParams.get("simulate") === "1";

  if (!bookingId) {
    return NextResponse.json({ error: "Missing bookingId" }, { status: 400 });
  }

  if (simulate) {
    // Demo-only escape hatch: never allowed once a real gateway is configured
    // for the booking's payment method.
    const booking = getBooking(bookingId);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    const realProvider =
      (booking.paymentMethod === "Baray" && barayConfigured()) ||
      (booking.paymentMethod === "ABA" && abaConfigured());
    if (realProvider) {
      return NextResponse.json(
        { error: "Simulation is only available when the gateway is not configured" },
        { status: 403 }
      );
    }
    const result = simulateBookingPayment(bookingId);
    if (!result.booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    return NextResponse.json({
      status: "SUCCESS",
      demo: true,
      booking: result.booking,
    });
  }

  const result = await pollBookingPayment(bookingId);
  if (result.status === "NOT_FOUND") {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  return NextResponse.json(result);
}