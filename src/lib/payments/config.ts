export const config = {
  appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  bakong: {
    baseUrl: (
      process.env.BAKONG_BASE_URL ??
      (process.env.NODE_ENV === "production"
        ? "https://api-bakong.nbc.gov.kh"
        : "https://sit-api-bakong.nbc.gov.kh")
    ).replace(/\/+$/, ""),
    accountId: process.env.BAKONG_ACCOUNT_ID ?? "",
    merchantName: process.env.BAKONG_MERCHANT_NAME ?? "cambobus",
    merchantCity: process.env.BAKONG_MERCHANT_CITY ?? "Phnom Penh",
    acquiringBank: process.env.BAKONG_ACQUIRING_BANK ?? "ABA",
    accessToken: process.env.BAKONG_ACCESS_TOKEN ?? "",
    currency: (process.env.BAKONG_CURRENCY ?? "USD").toUpperCase() as "USD" | "KHR",
    usdToKhr: Number(process.env.BAKONG_FX_RATE_USD_TO_KHR ?? 4100),
  },
  aba: {
    baseUrl: (
      process.env.ABA_PAYWAY_BASE_URL ??
      (process.env.NODE_ENV === "production"
        ? "https://checkout.payway.com.kh"
        : "https://checkout-sandbox.payway.com.kh")
    ).replace(/\/+$/, ""),
    merchantId: process.env.ABA_PAYWAY_MERCHANT_ID ?? "",
    apiKey: process.env.ABA_PAYWAY_API_KEY ?? "",
  },
  baray: {
    baseUrl: (process.env.BARAY_BASE_URL ?? "https://api.baray.io").replace(/\/+$/, ""),
    payUrl: (process.env.BARAY_PAY_URL ?? "https://pay.baray.io").replace(/\/+$/, ""),
    apiKey: process.env.BARAY_API_KEY ?? "",
    sk: process.env.BARAY_SK ?? "",
    iv: process.env.BARAY_IV ?? "",
    currency: (process.env.BARAY_CURRENCY ?? "USD").toUpperCase() as "USD" | "KHR",
    /**
     * Fixed reservation rule: the fraction of the booking total that is
     * charged up front via Baray. 1 = pay the full fare at booking time.
     */
    depositFraction: Math.max(0, Math.min(1, Number(process.env.BARAY_DEPOSIT_FRACTION ?? "1") || 1)),
  },
};

export function bakongConfigured(): boolean {
  return !!(config.bakong.accountId && config.bakong.merchantName && config.bakong.accessToken);
}

export function abaConfigured(): boolean {
  return !!(config.aba.merchantId && config.aba.apiKey);
}

export function barayConfigured(): boolean {
  return !!(config.baray.apiKey && config.baray.sk && config.baray.iv);
}

/**
 * Amount charged up front for a booking, based on the fixed deposit rule.
 * Defaults to the full total (BARAY_DEPOSIT_FRACTION=1).
 */
export function depositAmountUsd(totalUsd: number): number {
  return Math.round(totalUsd * config.baray.depositFraction * 100) / 100;
}

/** Remaining amount owed at pickup/payment after the deposit is paid. */
export function balanceDueUsd(totalUsd: number): number {
  return Math.round((totalUsd - depositAmountUsd(totalUsd)) * 100) / 100;
}

export function bookingAmountInCurrency(usd: number): { amount: number; currency: "USD" | "KHR" } {
  if (config.bakong.currency === "KHR") {
    return {
      amount: Math.round(usd * config.bakong.usdToKhr),
      currency: "KHR",
    };
  }
  return { amount: Math.round(usd * 100) / 100, currency: "USD" };
}