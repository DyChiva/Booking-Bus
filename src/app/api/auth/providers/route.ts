import { NextResponse } from "next/server";
import { authProviders } from "@/lib/auth-providers";

export async function GET() {
  return NextResponse.json(authProviders());
}