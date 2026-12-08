import crypto from "node:crypto";
import { balanceDueUsd, barayConfigured, config, depositAmountUsd } from "./config";
import { logPayment } from "@/lib/db";
import type { Booking } from "@/lib/types";
import type { BarayIntent } from "./types";

export const BARAY_LIFETIME_MIN = 15;
export const BARAY_TTL_MS = BARAY_LIFETIME_MIN * 60 * 1000;

/**
 * Thrown when Baray cannot create the payment intent. The caller should
 * surface this to the customer and release nothing (the booking stays
 * PENDING and expires on its own).
 */
export class BarayError extends Error {}

/**
 * Encrypts a request payload with AES-256-CBC (PKCS7 padding) using the
 * merchant secret key (sk) and initialization vector (iv). Returns Base64.
 */
export function encryptPayload(payload: unknown, sk: string, iv: string): string {
  const key = Buffer.from(sk, "base64");
  const ivBuffer = Buffer.from(iv, "base64");
  const cipher = crypto.createCipheriv("aes-256-cbc", key, ivBuffer);
  let encrypted = cipher.update(JSON.stringify(payload), "utf8");
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return encrypted.toString("base64");
}

/**
 * Decrypts the `encrypted_order_id` Baray sends in its payment webhook.
 * The decrypted value is our original order_id (the booking id).
 */
export function decryptOrderId(encryptedOrderId: string): string {
  const key = Buffer.from(config.baray.sk, "base64");
  const ivBuffer = Buffer.from(config.baray.iv, "base64");
  const data = Buffer.from(encryptedOrderId, "base64");
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, ivBuffer);
  let decrypted = decipher.update(data);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Creates a Baray payment intent for the booking.
 *
 * In real mode the encrypted payload is POSTed to `POST /pay` and the
 * customer is redirected to `https://pay.baray.io/{intent_id}`, where Baray
 * renders the bank choice (ABA / ACLEDA / Sathapana / Wing). The booking is
 * only confirmed when Baray's webhook reports the payment as received.
 *
 * In demo mode (credentials missing) no HTTP call is made and the intent is
 * marked `demo`, which lets the UI simulate the payment locally.
 */
export async function createBarayPayment(booking: Booking, origin: string): Promise<BarayIntent> {
  const demo = !barayConfigured();
  const orderId = booking.id;
  const amount = depositAmountUsd(booking.total);
  const currency: "USD" | "KHR" = config.baray.currency;
  const expiresAt = Date.now() + BARAY_TTL_MS;

  if (demo) {
    logPayment({
      bookingId: booking.id,
      provider: "Baray",
      reference: orderId,
      status: "PENDING",
      demo: true,
    });
    return {
      provider: "Baray",
      mode: "redirect",
      demo: true,
      checkoutUrl: null,
      orderId,
      reference: null,
      amount,
      currency,
      balanceDue: balanceDueUsd(booking.total),
      expiresAt,
    };
  }

  const payload = {
    amount: amount.toFixed(2),
    currency,
    order_id: orderId,
    tracking: {
      booking_id: orderId,
      customer_email: booking.passengerEmail,
      product: "Bus ticket",
    },
    order_details: {
      items: [
        {
          name: `Bus ${booking.from ?? ""} → ${booking.to ?? ""}`,
          price: booking.total,
        },
      ],
    },
    custom_success_url: `${origin}/booking/${orderId}?success=1`,
  };

  let data: { _id?: string; intent_id?: string; error?: string };
  try {
    const res = await fetch(`${config.baray.baseUrl}/pay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.baray.apiKey,
      },
      body: JSON.stringify({
        data: encryptPayload(payload, config.baray.sk, config.baray.iv),
      }),
      cache: "no-store",
    });
    data = (await res.json().catch(() => ({}))) as typeof data;
    if (!res.ok) {
      throw new BarayError(String(data.error ?? `Baray request failed (${res.status})`));
    }
  } catch (err) {
    logPayment({
      bookingId: booking.id,
      provider: "Baray",
      reference: orderId,
      status: "FAILED",
      request: JSON.stringify(payload),
      response: err instanceof Error ? err.message : String(err),
    });
    throw err instanceof BarayError
      ? err
      : new BarayError("Could not reach the Baray payment service");
  }

  const intentId = data._id ?? data.intent_id;
  if (!intentId) {
    throw new BarayError("Baray did not return an intent id");
  }

  logPayment({
    bookingId: booking.id,
    provider: "Baray",
    reference: intentId,
    status: "PENDING",
    request: JSON.stringify(payload),
    response: JSON.stringify(data),
  });

  return {
    provider: "Baray",
    mode: "redirect",
    demo: false,
    checkoutUrl: `${config.baray.payUrl}/${intentId}`,
    orderId,
    reference: intentId,
    amount,
    currency,
    balanceDue: balanceDueUsd(booking.total),
    expiresAt,
  };
}

/**
 * Extracts and decrypts the order id Baray signs into its webhook payload.
 * Returns the booking id and the bank code that processed the payment.
 */
export function verifyBarayWebhook(body: {
  encrypted_order_id?: unknown;
  bank?: unknown;
}): { orderId: string; bank?: string } {
  if (typeof body.encrypted_order_id !== "string" || !body.encrypted_order_id) {
    throw new BarayError("Missing encrypted_order_id");
  }
  let orderId: string;
  try {
    orderId = decryptOrderId(body.encrypted_order_id);
  } catch {
    throw new BarayError("Failed to decrypt encrypted_order_id");
  }
  return { orderId, bank: typeof body.bank === "string" ? body.bank : undefined };
}