import { NextResponse } from "next/server";
import { ensureSeeded, listCities } from "@/lib/db";

export async function GET() {
  ensureSeeded();
  return NextResponse.json({ cities: listCities() });
}