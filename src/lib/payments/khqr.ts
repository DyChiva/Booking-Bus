import { BakongKHQR, khqrData, IndividualInfo } from "bakong-khqr";
import { bookingAmountInCurrency, config } from "./config";

export interface KhqrResult {
  qr: string;
  md5: string;
  amount: number;
  currency: "USD" | "KHR";
}

/**
 * Builds a dynamic EMVCo KHQR payload for a booking using the official
 * Bakong SDK. The code is generated locally and paid by scanning with the
 * Bakong app or any participating banking app.
 */
export function generateBakongQr(opts: {
  bookingId: string;
  amountUsd: number;
  expiresAtMs: number;
}): KhqrResult {
  const bakong = config.bakong;
  const { amount, currency } = bookingAmountInCurrency(opts.amountUsd);

  const info = new IndividualInfo(
    bakong.accountId || "cambobus@aba",
    bakong.merchantName || "cambobus",
    bakong.merchantCity || "Phnom Penh",
    {
      currency: currency === "KHR" ? khqrData.currency.khr : khqrData.currency.usd,
      amount,
      billNumber: opts.bookingId,
      storeLabel: "cambobus",
      terminalLabel: `Booking ${opts.bookingId}`,
      expirationTimestamp: opts.expiresAtMs,
    }
  );

  const result = new BakongKHQR().generateIndividual(info);
  if (!result?.data?.qr || !result?.data?.md5) {
    throw new Error(
      result?.status?.errorCode || result?.status?.message || "KHQR generation failed"
    );
  }

  return { qr: result.data.qr, md5: result.data.md5, amount, currency };
}