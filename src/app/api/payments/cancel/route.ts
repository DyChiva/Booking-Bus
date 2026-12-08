import { NextRequest, NextResponse } from "next/server";
import { cancelBooking, ensureSeeded, getBooking } from "@/lib/db";

/**
 * Lets the customer abandon a pending payment. Seats are released and the
 * booking is cancelled so nothing stays locked.
 */
export async function POST(request: NextRequest) {
  ensureSeeded();
  const body = (await request.json().catch(() => null)) as { bookingId?: string } | null;
  const bookingId = body?.bookingId;
  if (!bookingId) {
    return NextResponse.json({ error: "Missing bookingId" }, { status: 400 });
  }
  const booking = getBooking(bookingId);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  cancelBooking(bookingId, "CANCELLED");
  return NextResponse.json({ ok: true });
}