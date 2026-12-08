import crypto from "node:crypto";
import { abaConfigured, config } from "./config";
import { logPayment } from "@/lib/db";
import type { Booking } from "@/lib/types";
import type { AbaIntent, AbaPaymentOption } from "./types";

export const ABA_LIFETIME_MIN = 15;
export const ABA_TTL_MS = ABA_LIFETIME_MIN * 60 * 1000;

/** UTC timestamp in YYYYMMDDHHmmss */
function reqTimeNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`
  );
}

const b64 = (v: string) => Buffer.from(v, "utf8").toString("base64");

/**
 * Canonical field order used when signing the purchase request with
 * HMAC-SHA512. Any field we are not using is sent as an empty value so that
 * the payload PayWay receives matches the hashed concatenation exactly.
 */
const PURCHASE_HASH_FIELDS = [
  "req_time",
  "merchant_id",
  "tran_id",
  "amount",
  "items",
  "shipping",
  "firstname",
  "lastname",
  "email",
  "phone",
  "type",
  "payment_option",
  "return_url",
  "cancel_url",
  "continue_success_url",
  "return_deeplink",
  "currency",
  "custom_fields",
  "return_params",
  "payout",
  "lifetime",
  "additional_params",
  "google_pay_token",
  "skip_success_page",
] as const;

type PurchaseFields = Partial<Record<(typeof PURCHASE_HASH_FIELDS)[number], string>> & {
  req_time: string;
  merchant_id: string;
  tran_id: string;
  amount: string;
  hash?: string;
  /**
   * Not part of the signed concatenation (see PayWay's hash spec), but the
   * checkout UI needs them to render PayWay's hosted page and to force the
   * Checkout service (instead of the QR Payment gate) on profiles that offer
   * both.
   */
  view_type?: string;
  payment_gate?: string;
};

function signPurchase(fields: PurchaseFields): string {
  const data = PURCHASE_HASH_FIELDS.map((key) => fields[key] ?? "").join("");
  return crypto.createHmac("sha512", config.aba.apiKey).update(data, "utf8").digest("base64");
}

export function createAbaPayment(
  booking: Booking,
  origin: string,
  paymentOption?: AbaPaymentOption
): AbaIntent {
  const demo = !abaConfigured();
  const ref = booking.id;
  const expiresAt = Date.now() + ABA_TTL_MS;

  const items = b64(
    JSON.stringify([
      {
        name: `Bus ${booking.from ?? ""} → ${booking.to ?? ""}`,
        quantity: booking.seatCount,
        price: booking.baseFare,
      },
    ])
  );

  const nameParts = booking.passengerName.trim().split(/\s+/);
  const firstname = nameParts.shift() ?? "";
  const lastname = nameParts.join(" ").slice(0, 100) || firstname;

  const fields: PurchaseFields = {
    req_time: reqTimeNow(),
    merchant_id: config.aba.merchantId,
    tran_id: ref,
    amount: booking.total.toFixed(2),
    items,
    shipping: "",
    firstname: firstname.slice(0, 100),
    lastname,
    email: booking.passengerEmail.slice(0, 50),
    phone: booking.passengerPhone.slice(0, 20),
    type: "purchase",
    // Preselect the method the customer chose in our checkout. Empty means
    // PayWay shows every option enabled on the merchant profile.
    payment_option: paymentOption ?? "",
    // Only `return_url` is Base64-encoded (PayWay POSTs the signed result
    // there as JSON, so it must be an API route, not the booking page).
    return_url: b64(`${origin}/api/payments/aba/callback`),
    // `cancel_url` and `continue_success_url` are plain URLs: PayWay redirects
    // the browser to them directly. Encoding these returns a 404 because the
    // browser is sent to the Base64 string itself.
    cancel_url: `${origin}/booking/${ref}?cancelled=1`,
    continue_success_url: `${origin}/booking/${ref}?success=1`,
    return_deeplink: "",
    currency: "USD",
    custom_fields: "",
    return_params: "",
    payout: "",
    lifetime: String(ABA_LIFETIME_MIN),
    additional_params: "",
    google_pay_token: "",
    skip_success_page: "1",
    // Redirect the payer to PayWay's hosted checkout page in the same tab.
    // The client POSTs this payload as a form, so these must not be signed.
    view_type: "hosted_view",
    payment_gate: "0",
  };
  fields.hash = signPurchase(fields);

  // The signature is computed over every canonical field (unused ones as an
  // empty string), but PayWay validates some optional fields when they are
  // present. For example an empty `shipping` returns "10: Wrong shipping
  // price", so only post fields that actually have a value.
  const formFields: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (key === "hash" || (typeof value === "string" && value !== "")) {
      formFields[key] = value;
    }
  }

  logPayment({
    bookingId: booking.id,
    provider: "ABA",
    reference: ref,
    status: "PENDING",
    demo,
  });

  return {
    provider: "ABA",
    mode: "redirect",
    demo,
    checkoutUrl: `${config.aba.baseUrl}/api/payment-gateway/v1/payments/purchase`,
    fields: formFields,
    expiresAt,
  };
}

interface AbaCheckResponse {
  data?: {
    /** 0 = APPROVED/PRE-AUTH, 2 = PENDING, 3 = DECLINED, 4 = REFUNDED, 7 = CANCELLED */
    payment_status_code?: number;
    payment_status?: string;
    payment_amount?: number;
    apv?: string;
  };
  status?: {
    /** "00" only means the check-transaction call itself succeeded — NOT that the payment did. */
    code?: string;
    message?: string;
  };
}

/**
 * Verifies a transaction with PayWay's check-transaction-2 endpoint.
 * Server-side fallback when the pushback callback has not arrived yet.
 */
export async function checkAbaTransaction(tranId: string): Promise<{ paid: boolean; bankRef?: string }> {
  if (!abaConfigured()) return { paid: false };
  try {
    const req_time = reqTimeNow();
    const data = `${req_time}${config.aba.merchantId}${tranId}`;
    const hash = crypto.createHmac("sha512", config.aba.apiKey).update(data, "utf8").digest("base64");
    const res = await fetch(
      `${config.aba.baseUrl}/api/payment-gateway/v1/payments/check-transaction-2`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          req_time,
          merchant_id: config.aba.merchantId,
          tran_id: tranId,
          hash,
        }),
        cache: "no-store",
      }
    );
    if (!res.ok) return { paid: false };
    const json = (await res.json()) as AbaCheckResponse;
    // Look at the transaction's payment status, not the API status. An unpaid
    // transaction still returns status.code "00".
    const paid =
      json?.data?.payment_status_code === 0 ||
      json?.data?.payment_status === "APPROVED";
    return { paid, bankRef: json?.data?.apv };
  } catch {
    return { paid: false };
  }
}

/**
 * Verifies the HMAC-SHA512 signature PayWay sends in the
 * `X-PayWay-Hmac-Sha512` header of its pushback callback. The payload is
 * sorted by key (ascending) and every value concatenated before hashing.
 */
export function verifyAbaCallback(
  payload: Record<string, unknown>,
  signature: string
): boolean {
  if (!config.aba.apiKey || !signature) return false;
  try {
    const data = Object.keys(payload)
      .sort()
      .map((key) => {
        const value = payload[key];
        return typeof value === "object" && value !== null
          ? JSON.stringify(value)
          : String(value ?? "");
      })
      .join("");
    const computed = crypto
      .createHmac("sha512", config.aba.apiKey)
      .update(data, "utf8")
      .digest("base64");
    const a = Buffer.from(computed, "ascii");
    const b = Buffer.from(signature, "ascii");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}