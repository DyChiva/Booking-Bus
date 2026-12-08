import { NextResponse } from "next/server";
import {
  appOrigin,
  authProviders,
  facebookClientId,
  FACEBOOK_API_VERSION,
} from "@/lib/auth-providers";

export async function GET(request: Request) {
  const providers = authProviders();
  if (!providers.facebook.configured) {
    return NextResponse.json(
      { error: "Facebook sign-in is not configured" },
      { status: 501 }
    );
  }

  const { searchParams } = new URL(request.url);
  const next = searchParams.get("next") ?? "/bookings";
  const state = Buffer.from(next).toString("base64url");

  const params = new URLSearchParams({
    client_id: facebookClientId(),
    redirect_uri: `${appOrigin()}/api/auth/facebook/callback`,
    response_type: "code",
    scope: "email,public_profile",
    state,
  });

  return NextResponse.redirect(
    `https://www.facebook.com/${FACEBOOK_API_VERSION}/dialog/oauth?${params.toString()}`
  );
}
