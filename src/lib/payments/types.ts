export interface BakongIntent {
  provider: "Bakong";
  mode: "qr";
  demo: boolean;
  qr: string;
  md5: string;
  amount: number;
  currency: "USD" | "KHR";
  expiresAt: number;
}

/** PayWay `payment_option` values that our checkout exposes. */
export type AbaPaymentOption = "cards" | "abapay_khqr";

export interface AbaIntent {
  provider: "ABA";
  mode: "redirect";
  demo: boolean;
  checkoutUrl: string;
  fields: Record<string, string>;
  expiresAt: number;
}

export interface BarayIntent {
  provider: "Baray";
  mode: "redirect";
  demo: boolean;
  /** https://pay.baray.io/{intent_id} when not in demo mode */
  checkoutUrl: string | null;
  /** Our booking id, used as Baray's order_id */
  orderId: string;
  /** Baray intent id (itn-…) once created; null in demo mode */
  reference: string | null;
  /** Amount actually charged (deposit per the fixed rule) */
  amount: number;
  currency: "USD" | "KHR";
  /** Remaining balance owed after the deposit */
  balanceDue: number;
  expiresAt: number;
}

export type PaymentIntent = BakongIntent | AbaIntent | BarayIntent;

export interface PaymentStatusResponse {
  status: "PENDING" | "SUCCESS" | "FAILED";
  demo: boolean;
  booking?: {
    id: string;
    status: string;
    paymentStatus: string;
  };
}