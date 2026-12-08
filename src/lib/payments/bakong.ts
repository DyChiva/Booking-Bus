import { bakongConfigured, config } from "./config";
import { generateBakongQr } from "./khqr";
import { logPayment } from "@/lib/db";
import type { Booking } from "@/lib/types";
import type { BakongIntent } from "./types";

export const BAKONG_QR_TTL_MS = 10 * 60 * 1000;

export function createBakongPayment(booking: Booking): BakongIntent {
  const demo = !bakongConfigured();
  const expiresAt = Date.now() + BAKONG_QR_TTL_MS;
  const { qr, md5, amount, currency } = generateBakongQr({
    bookingId: booking.id,
    amountUsd: booking.total,
    expiresAtMs: expiresAt,
  });

  logPayment({
    bookingId: booking.id,
    provider: "Bakong",
    reference: md5,
    status: "PENDING",
    demo,
  });

  return {
    provider: "Bakong",
    mode: "qr",
    demo,
    qr,
    md5,
    amount,
    currency,
    expiresAt,
  };
}

interface BakongCheckResponse {
  responseCode?: number;
  responseMessage?: string;
  data?: {
    hash?: string;
    fromAccountId?: string;
    toAccountId?: string;
    currency?: string;
    amount?: number | string;
    description?: string | null;
  } | null;
}

/**
 * Queries Bakong Open API for a transaction by the MD5 hash of the QR
 * string. Only meaningful in production (and from a Cambodian-hosted server);
 * in dev/sandbox this is a no-op returning false.
 */
export async function checkBakongTransaction(md5: string): Promise<{
  paid: boolean;
  payer?: string;
}> {
  if (!bakongConfigured()) return { paid: false };
  try {
    const res = await fetch(`${config.bakong.baseUrl}/v1/check_transaction_by_md5`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.bakong.accessToken}`,
      },
      body: JSON.stringify({ md5 }),
      cache: "no-store",
    });
    if (!res.ok) return { paid: false };
    const json = (await res.json()) as BakongCheckResponse;
    const data = json?.data;
    if (!data || data.amount == null) return { paid: false };
    return { paid: true, payer: data.fromAccountId };
  } catch {
    return { paid: false };
  }
}