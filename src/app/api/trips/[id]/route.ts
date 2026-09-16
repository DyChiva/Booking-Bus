import { NextResponse } from "next/server";
import { ensureSeeded, getSeatAvailability, getTrip } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/trips/[id]">) {
  ensureSeeded();
  const { id } = await ctx.params;
  const tripId = Number(id);
  if (!Number.isInteger(tripId) || tripId <= 0) {
    return NextResponse.json({ error: "Invalid trip id" }, { status: 400 });
  }

  const { searchParams } = new URL(_req.url);
  const date = searchParams.get("date")?.trim() ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  const trip = getTrip(tripId, date);
  if (!trip) {
    return NextResponse.json({ error: "Trip not found or sold out" }, { status: 404 });
  }

  const seats = getSeatAvailability(tripId, date);
  return NextResponse.json({ trip, seats, date });
}