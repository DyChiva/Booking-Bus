import { NextResponse } from "next/server";
import { startSession } from "@/lib/auth";
import {
  appOrigin,
  authProviders,
  facebookClientId,
  facebookClientSecret,
  FACEBOOK_API_VERSION,
  safeNextPath,
} from "@/lib/auth-providers";
import { findOrCreateOAuthUser } from "@/lib/db";

interface FacebookUserInfo {
  id?: string;
  email?: string;
  name?: string;
  picture?: { data?: { url?: string } };
}

export async function GET(request: Request) {
  const providers = authProviders();
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("state"));

  const fail = () =>
    NextResponse.redirect(
      `${appOrigin()}/login?error=facebook&next=${encodeURIComponent(next)}`
    );

  if (!providers.facebook.configured || !code) {
    return fail();
  }

  let token: { access_token?: string };
  try {
    const tokenRes = await fetch(
      `https://graph.facebook.com/${FACEBOOK_API_VERSION}/oauth/access_token?${new URLSearchParams(
        {
          client_id: facebookClientId(),
          redirect_uri: `${appOrigin()}/api/auth/facebook/callback`,
          client_secret: facebookClientSecret(),
          code,
        }
      ).toString()}`,
      { headers: { Accept: "application/json" } }
    );
    token = (await tokenRes.json()) as { access_token?: string };
  } catch {
    return fail();
  }

  if (!token.access_token) {
    return fail();
  }

  let info: FacebookUserInfo;
  try {
    const infoRes = await fetch(
      `https://graph.facebook.com/${FACEBOOK_API_VERSION}/me?fields=id,name,email,picture&access_token=${encodeURIComponent(
        token.access_token
      )}`,
      { headers: { Accept: "application/json" } }
    );
    info = (await infoRes.json()) as FacebookUserInfo;
  } catch {
    return fail();
  }

  if (!info.id) {
    return fail();
  }

  const email = info.email || `${info.id}@facebook.local`;
  const user = findOrCreateOAuthUser({
    provider: "facebook",
    providerId: String(info.id),
    email,
    name: info.name || "Facebook User",
    avatarUrl: info.picture?.data?.url ?? null,
  });

  await startSession(user.id);
  return NextResponse.redirect(`${appOrigin()}${next}`);
}
