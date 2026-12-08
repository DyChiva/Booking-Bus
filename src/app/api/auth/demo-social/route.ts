import { NextResponse } from "next/server";
import { startSession } from "@/lib/auth";
import { authProviders } from "@/lib/auth-providers";
import { findOrCreateOAuthUser } from "@/lib/db";

/**
 * Development-only fallback: simulates a Google/Telegram sign-in so the
 * flow can be tested before real provider credentials are configured.
 */
export async function POST(request: Request) {
  const providers = authProviders();
  let body: { provider?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const provider = body.provider === "telegram"
    ? "telegram"
    : body.provider === "facebook"
      ? "facebook"
      : "google";
  const status =
    provider === "telegram"
      ? providers.telegram
      : provider === "facebook"
        ? providers.facebook
        : providers.google;

  if (!status.demo) {
    return NextResponse.json(
      { error: "Demo sign-in is unavailable for this provider" },
      { status: 403 }
    );
  }

  const demo =
    provider === "telegram"
      ? {
          email: "telegram-demo@cambobus.local",
          name: "Telegram Demo User",
        }
      : provider === "facebook"
        ? {
            email: "facebook-demo@cambobus.local",
            name: "Facebook Demo User",
          }
        : {
            email: "google-demo@cambobus.local",
            name: "Google Demo User",
          };

  const user = findOrCreateOAuthUser({
    provider,
    providerId: "demo",
    email: demo.email,
    name: demo.name,
  });

  await startSession(user.id);
  return NextResponse.json({ ok: true, user });
}