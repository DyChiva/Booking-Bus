declare module "bakong-khqr" {
  export type KhmerCurrency = "usd" | "khr";

  export namespace khqrData {
    const currency: Record<KhmerCurrency, string>;
    const bankName: string[];
  }

  export type IndividualInfoOptions = {
    currency: string;
    amount: number;
    billNumber?: string;
    storeLabel?: string;
    terminalLabel?: string;
    expirationTimestamp?: number;
    merchantType?: string;
    acquiringBank?: string;
  };

  export class IndividualInfo {
    constructor(
      accountId: string,
      merchantName: string,
      merchantCity: string,
      options: IndividualInfoOptions
    );
  }

  export class BakongKHQR {
    generateIndividual(info: IndividualInfo): {
      status: { code: string; errorCode?: string; message?: string };
      data?: { qr?: string; md5?: string };
    };
  }
}