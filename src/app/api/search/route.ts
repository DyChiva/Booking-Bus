import { NextResponse } from "next/server";
import { ensureSeeded, searchTrips } from "@/lib/db";

export async function GET(request: Request) {
  ensureSeeded();
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from")?.trim() ?? "";
  const to = searchParams.get("to")?.trim() ?? "";
  const date = searchParams.get("date")?.trim() ?? "";

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!from || !to || !dateRegex.test(date)) {
    return NextResponse.json({ error: "Missing or invalid search parameters" }, { status: 400 });
  }
  if (from === to) {
    return NextResponse.json({ error: "Source and destination must be different" }, { status: 400 });
  }

  const trips = searchTrips(from, to, date);
  return NextResponse.json({ trips, from, to, date });
}