import { NextResponse } from "next/server";
import { createBooking, ensureSeeded, getTrip, listBookingsForUser } from "@/lib/db";
import { currentUser } from "@/lib/auth";

export async function GET() {
  ensureSeeded();
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const bookings = listBookingsForUser(user.id);
  return NextResponse.json({ bookings });
}

interface BookingBody {
  tripId?: number;
  travelDate?: string;
  passengerName?: string;
  passengerEmail?: string;
  passengerPhone?: string;
  passengerAge?: number | null;
  passengerGender?: string | null;
  passengerIdNumber?: string | null;
  boardingPoint?: string;
  droppingPoint?: string;
  seats?: (string | number)[];
  paymentMethod?: string;
}

export async function POST(request: Request) {
  ensureSeeded();
  const user = await currentUser();

  let body: BookingBody;
  try {
    body = (await request.json()) as BookingBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tripId = Number(body.tripId);
  const travelDate = body.travelDate;
  if (!Number.isInteger(tripId) || tripId <= 0 || !travelDate) {
    return NextResponse.json({ error: "Missing trip or date" }, { status: 400 });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    return NextResponse.json({ error: "Invalid travel date" }, { status: 400 });
  }

  const trip = getTrip(tripId, travelDate);
  if (!trip) {
    return NextResponse.json({ error: "Trip not found or sold out" }, { status: 404 });
  }

  const seats = (body.seats ?? [])
    .map((s) => Number(s))
    .filter((s) => Number.isInteger(s) && s >= 1 && s <= trip.totalSeats);

  if (seats.length === 0) {
    return NextResponse.json({ error: "Please select at least one seat" }, { status: 400 });
  }
  if (seats.length > trip.seatsAvailable) {
    return NextResponse.json({ error: "Not enough seats available" }, { status: 409 });
  }
  if (seats.length > 6) {
    return NextResponse.json({ error: "You can book up to 6 seats at a time" }, { status: 400 });
  }

  const required = [
    "passengerName",
    "passengerEmail",
    "passengerPhone",
    "boardingPoint",
    "droppingPoint",
    "paymentMethod",
  ] as const;
  for (const field of required) {
    if (!body[field] || typeof body[field] !== "string" || !String(body[field]).trim()) {
      return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
    }
  }
  if (!/@/.test(body.passengerEmail ?? "")) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }
  if (!trip.boardingPoints.includes(body.boardingPoint!)) {
    return NextResponse.json({ error: "Invalid boarding point" }, { status: 400 });
  }
  if (!trip.droppingPoints.includes(body.droppingPoint!)) {
    return NextResponse.json({ error: "Invalid dropping point" }, { status: 400 });
  }

  const baseFare = Math.round(trip.price * seats.length * 100) / 100;
  const taxes = Math.round(baseFare * 0.08 * 100) / 100;

  const result = createBooking({
    userId: user?.id ?? null,
    tripId,
    travelDate,
    passengerName: body.passengerName!.trim(),
    passengerEmail: body.passengerEmail!.trim(),
    passengerPhone: body.passengerPhone!.trim(),
    passengerAge: body.passengerAge ?? null,
    passengerGender: body.passengerGender ?? null,
    passengerIdNumber: body.passengerIdNumber ?? null,
    boardingPoint: body.boardingPoint!,
    droppingPoint: body.droppingPoint!,
    seats: seats.map((s) => String(s)),
    paymentMethod: body.paymentMethod!,
    baseFare,
    taxes,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json({ booking: result.booking }, { status: 201 });
}