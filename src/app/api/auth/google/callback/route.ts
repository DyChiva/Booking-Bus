import { NextResponse } from "next/server";
import { startSession } from "@/lib/auth";
import {
  appOrigin,
  authProviders,
  googleClientId,
  googleClientSecret,
  safeNextPath,
} from "@/lib/auth-providers";
import { findOrCreateOAuthUser } from "@/lib/db";

interface GoogleUserInfo {
  id?: string;
  email?: string;
  name?: string;
  picture?: string;
}

export async function GET(request: Request) {
  const providers = authProviders();
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("state"));

  const fail = () =>
    NextResponse.redirect(
      `${appOrigin()}/login?error=google&next=${encodeURIComponent(next)}`
    );

  if (!providers.google.configured || !code) {
    return fail();
  }

  let token: { access_token?: string };
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: googleClientId(),
        client_secret: googleClientSecret(),
        redirect_uri: `${appOrigin()}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    token = (await tokenRes.json()) as { access_token?: string };
  } catch {
    return fail();
  }

  if (!token.access_token) {
    return fail();
  }

  let info: GoogleUserInfo;
  try {
    const infoRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    info = (await infoRes.json()) as GoogleUserInfo;
  } catch {
    return fail();
  }

  if (!info.id) {
    return fail();
  }

  const email = info.email || `${info.id}@google.local`;
  const user = findOrCreateOAuthUser({
    provider: "google",
    providerId: String(info.id),
    email,
    name: info.name || "Google User",
    avatarUrl: info.picture ?? null,
  });

  await startSession(user.id);
  return NextResponse.redirect(`${appOrigin()}${next}`);
}