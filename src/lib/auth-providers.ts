/**
 * OAuth provider configuration. Google + Telegram are fully config-driven:
 * when credentials are missing the app falls back to a demo sign-in in
 * development so the flow can still be exercised end to end.
 */
const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export function appOrigin(): string {
  return appUrl;
}

export interface AuthProviderStatus {
  google: { configured: boolean; demo: boolean };
  facebook: { configured: boolean; demo: boolean };
  telegram: { configured: boolean; demo: boolean; botUsername: string };
}

export function authProviders(): AuthProviderStatus {
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
  const facebookConfigured = Boolean(
    process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET
  );
  const telegramConfigured = Boolean(
    process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_USERNAME
  );
  const demo = process.env.NODE_ENV !== "production";
  return {
    google: { configured: googleConfigured, demo: demo && !googleConfigured },
    facebook: { configured: facebookConfigured, demo: demo && !facebookConfigured },
    telegram: {
      configured: telegramConfigured,
      demo: demo && !telegramConfigured,
      botUsername: process.env.TELEGRAM_BOT_USERNAME ?? "",
    },
  };
}

export function googleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID ?? "";
}

export function googleClientSecret(): string {
  return process.env.GOOGLE_CLIENT_SECRET ?? "";
}

export function facebookClientId(): string {
  return process.env.FACEBOOK_CLIENT_ID ?? "";
}

export function facebookClientSecret(): string {
  return process.env.FACEBOOK_CLIENT_SECRET ?? "";
}

export const FACEBOOK_API_VERSION = "v21.0";

export function telegramBotToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN ?? "";
}

/** Decodes the OAuth `state` value back to a safe local path. */
export function safeNextPath(state: string | null, fallback = "/bookings"): string {
  if (!state) return fallback;
  try {
    const decoded = Buffer.from(state, "base64url").toString("utf8");
    return decoded.startsWith("/") ? decoded : fallback;
  } catch {
    return fallback;
  }
}