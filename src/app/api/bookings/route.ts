import { NextRequest, NextResponse } from "next/server";
import { createBooking, ensureSeeded, confirmBooking, getTrip, listBookingsForUser } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { createPaymentIntent } from "@/lib/payments/service";
import type { AbaPaymentOption } from "@/lib/payments/types";

export async function GET() {
  ensureSeeded();
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const bookings = listBookingsForUser(user.id);
  return NextResponse.json({ bookings });
}

interface BookingPassenger {
  name?: string;
  gender?: string | null;
  idNumber?: string | null;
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
  passengers?: BookingPassenger[];
  boardingPoint?: string;
  droppingPoint?: string;
  seats?: (string | number)[];
  paymentMethod?: string;
  /** PayWay `payment_option` chosen in the checkout UI. */
  paymentOption?: string;
}

export async function POST(request: NextRequest) {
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
  const PAYMENT_METHODS = ["ABA"] as const;
  if (!(PAYMENT_METHODS as readonly string[]).includes(body.paymentMethod!)) {
    return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
  }
  // PayWay only accepts the values documented for `payment_option`. Reject
  // anything else instead of forwarding untrusted input into the signed hash.
  const ABA_PAYMENT_OPTIONS: readonly AbaPaymentOption[] = ["cards", "abapay_khqr"];
  let paymentOption: AbaPaymentOption | undefined;
  if (body.paymentOption !== undefined && body.paymentOption !== "") {
    if (!(ABA_PAYMENT_OPTIONS as readonly string[]).includes(body.paymentOption)) {
      return NextResponse.json({ error: "Invalid payment option" }, { status: 400 });
    }
    paymentOption = body.paymentOption as AbaPaymentOption;
  }
  if (trip.international && !String(body.passengerIdNumber ?? "").trim()) {
    return NextResponse.json(
      { error: "Passport number is required for cross-border travel" },
      { status: 400 }
    );
  }
  if (!/@/.test(body.passengerEmail ?? "")) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  // One passenger per seat, all required.
  const passengers: BookingPassenger[] = body.passengers ?? [
    {
      name: body.passengerName,
      gender: body.passengerGender,
      idNumber: body.passengerIdNumber,
    },
  ];
  if (passengers.length !== seats.length) {
    return NextResponse.json(
      { error: `Passenger details are required for each of the ${seats.length} selected seat(s)` },
      { status: 400 }
    );
  }
  for (let i = 0; i < passengers.length; i++) {
    const p = passengers[i];
    if (!p || typeof p.name !== "string" || !p.name.trim()) {
      return NextResponse.json({ error: `Passenger ${i + 1}: full name is required` }, { status: 400 });
    }
    if (!p.gender || typeof p.gender !== "string" || !p.gender.trim()) {
      return NextResponse.json({ error: `Passenger ${i + 1}: gender is required` }, { status: 400 });
    }
    if (i === 0 && (!body.passengerName || !String(body.passengerName).trim())) {
      return NextResponse.json({ error: "Missing required field: passengerName" }, { status: 400 });
    }
    if (trip.international && (!p.idNumber || typeof p.idNumber !== "string" || !p.idNumber.trim())) {
      return NextResponse.json(
        { error: `Passenger ${i + 1}: passport number is required for cross-border travel` },
        { status: 400 }
      );
    }
  }

  if (!trip.boardingPoints.includes(body.boardingPoint!)) {
    return NextResponse.json({ error: "Invalid boarding point" }, { status: 400 });
  }
  if (!trip.droppingPoints.includes(body.droppingPoint!)) {
    return NextResponse.json({ error: "Invalid dropping point" }, { status: 400 });
  }

  const baseFare = Math.round(trip.price * seats.length * 100) / 100;
  const taxes = 0;

  const result = createBooking({
    userId: user?.id ?? null,
    tripId,
    travelDate,
    passengerName: body.passengerName !== undefined && String(body.passengerName).trim()
      ? String(body.passengerName).trim()
      : String(passengers[0].name).trim(),
    passengerEmail: body.passengerEmail!.trim(),
    passengerPhone: body.passengerPhone!.trim(),
    passengerAge: body.passengerAge ?? null,
    passengerGender: passengers[0].gender ?? body.passengerGender ?? null,
    passengerIdNumber: passengers.some((p) => p.idNumber)
      ? String(passengers[0].idNumber ?? passengers.find((p) => p.idNumber)?.idNumber ?? "").trim() || null
      : null,
    passengers: passengers.map((p) => ({
      name: String(p.name).trim(),
      gender: p.gender ? String(p.gender).trim() : null,
      idNumber: p.idNumber ? String(p.idNumber).trim() : null,
    })),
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
  if (!result.booking) {
    return NextResponse.json({ error: "Booking could not be created" }, { status: 500 });
  }

  const origin =
    request.headers.get("origin") ??
    `${request.nextUrl.protocol}//${request.nextUrl.host}`;

  let payment;
  try {
    payment = await createPaymentIntent(result.booking, origin, paymentOption);
  } catch (err) {
    // The gateway could not be reached (e.g. Baray is unreachable or
    // returned an error). The booking stays PENDING and expires on its own.
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment could not be initiated" },
      { status: 502 }
    );
  }

  if (payment) {
    // Baray / ABA: hold the seats until payment is verified.
    return NextResponse.json({ booking: result.booking, payment }, { status: 201 });
  }

  // Card / Wing are simulated: confirm the ticket instantly.
  const confirmed = confirmBooking(result.booking.id);
  if (!confirmed) {
    return NextResponse.json({ error: "Booking could not be confirmed" }, { status: 500 });
  }
  return NextResponse.json({ booking: confirmed }, { status: 201 });
}
