import { NextResponse } from "next/server";
import { appOrigin, authProviders, googleClientId } from "@/lib/auth-providers";

export async function GET(request: Request) {
  const providers = authProviders();
  if (!providers.google.configured) {
    return NextResponse.json(
      { error: "Google sign-in is not configured" },
      { status: 501 }
    );
  }

  const { searchParams } = new URL(request.url);
  const next = searchParams.get("next") ?? "/bookings";
  const state = Buffer.from(next).toString("base64url");

  const params = new URLSearchParams({
    client_id: googleClientId(),
    redirect_uri: `${appOrigin()}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    state,
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}