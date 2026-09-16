import { NextResponse } from "next/server";
import { ensureSeeded, getBooking } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/bookings/[id]">) {
  ensureSeeded();
  const { id } = await ctx.params;
  const booking = getBooking(id);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  return NextResponse.json({ booking });
}