import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { startSession } from "@/lib/auth";
import { authProviders, telegramBotToken } from "@/lib/auth-providers";
import { findOrCreateOAuthUser } from "@/lib/db";
import type { User } from "@/lib/types";

interface TelegramAuthData {
  id: string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date?: string;
  hash?: string;
}

/**
 * Verifies a Telegram Login Widget data packet. The widget signs a
 * `data_check_string` (all fields except `hash`, sorted by key, joined
 * with newlines as `key=value`) with HMAC-SHA256 keyed on sha256(bot_token).
 */
function verifyTelegram(data: TelegramAuthData, botToken: string): boolean {
  if (!botToken || !data.hash) return false;

  const record = data as unknown as Record<string, string | undefined>;
  const dataCheckString = Object.keys(record)
    .filter((key) => key !== "hash")
    .sort()
    .map((key) => `${key}=${record[key] ?? ""}`)
    .join("\n");

  const secret = crypto.createHash("sha256").update(botToken, "utf8").digest();
  const computed = crypto
    .createHmac("sha256", secret)
    .update(dataCheckString, "utf8")
    .digest("hex");

  const a = Buffer.from(computed, "ascii");
  const b = Buffer.from(data.hash, "ascii");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const providers = authProviders();
  if (!providers.telegram.configured) {
    return NextResponse.json({ error: "Telegram sign-in is not configured" }, { status: 501 });
  }

  let data: TelegramAuthData;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!data.id || !verifyTelegram(data, telegramBotToken())) {
    return NextResponse.json({ error: "Invalid Telegram data" }, { status: 401 });
  }

  const name = [data.first_name, data.last_name].filter(Boolean).join(" ").trim();
  const user: User = findOrCreateOAuthUser({
    provider: "telegram",
    providerId: String(data.id),
    email: `${data.id}@telegram.local`,
    name: name || "Telegram User",
    avatarUrl: data.photo_url ?? null,
  });

  await startSession(user.id);
  return NextResponse.json({ ok: true, user });
}