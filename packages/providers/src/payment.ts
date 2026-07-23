import { createHmac, timingSafeEqual } from "node:crypto";
import type { MoneyMinor } from "@agrovest/finance";

export type PaymentProviderName =
  "MOCK_PAYMENT" | "MANUAL_BANK_TRANSFER" | "PAYSTACK" | "FLUTTERWAVE";

export interface PaymentInitiation {
  provider: PaymentProviderName;
  providerReference: string;
  status: "PENDING" | "AWAITING_EVIDENCE";
  checkoutUrl?: string;
  bankInstruction?: {
    accountName: string;
    bankName: string;
    maskedAccountNumber: string;
    uniqueReference: string;
    expiresAt: Date;
  };
}

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  initiate(input: {
    paymentReference: string;
    amountMinor: MoneyMinor;
    currency: string;
    email: string;
    expiresAt: Date;
  }): Promise<PaymentInitiation>;
  verifyWebhook(input: { signature: string; rawBody: Uint8Array }): Promise<boolean>;
}

export class MockPaymentProvider implements PaymentProvider {
  readonly name = "MOCK_PAYMENT" as const;

  constructor(private readonly webhookSecret: string) {}

  async initiate(input: {
    paymentReference: string;
    amountMinor: MoneyMinor;
    currency: string;
    email: string;
    expiresAt: Date;
  }): Promise<PaymentInitiation> {
    return {
      provider: this.name,
      providerReference: `MOCK-${input.paymentReference}`,
      status: "PENDING",
      checkoutUrl: `/portal/investor/payment/mock?reference=${encodeURIComponent(input.paymentReference)}`,
    };
  }

  signWebhook(rawBody: Uint8Array): string {
    return createHmac("sha256", this.webhookSecret).update(rawBody).digest("hex");
  }

  async verifyWebhook(input: { signature: string; rawBody: Uint8Array }): Promise<boolean> {
    const expected = Buffer.from(this.signWebhook(input.rawBody), "hex");
    let supplied: Buffer;
    try {
      supplied = Buffer.from(input.signature, "hex");
    } catch {
      return false;
    }
    return expected.length === supplied.length && timingSafeEqual(expected, supplied);
  }
}

export interface ManualBankConfiguration {
  accountName: string;
  bankName: string;
  accountNumber: string;
}

export class ManualBankTransferProvider implements PaymentProvider {
  readonly name = "MANUAL_BANK_TRANSFER" as const;

  constructor(private readonly configuration: ManualBankConfiguration | null) {}

  async initiate(input: {
    paymentReference: string;
    amountMinor: MoneyMinor;
    currency: string;
    email: string;
    expiresAt: Date;
  }): Promise<PaymentInitiation> {
    if (!this.configuration) {
      throw new Error(
        "Manual bank transfer has not been configured by an authorised administrator.",
      );
    }
    const digits = this.configuration.accountNumber.replace(/\D/g, "");
    return {
      provider: this.name,
      providerReference: input.paymentReference,
      status: "AWAITING_EVIDENCE",
      bankInstruction: {
        accountName: this.configuration.accountName,
        bankName: this.configuration.bankName,
        maskedAccountNumber: `******${digits.slice(-4)}`,
        uniqueReference: input.paymentReference,
        expiresAt: input.expiresAt,
      },
    };
  }

  async verifyWebhook(): Promise<boolean> {
    return false;
  }
}

abstract class HttpPaymentProvider implements PaymentProvider {
  abstract readonly name: "PAYSTACK" | "FLUTTERWAVE";

  constructor(
    protected readonly secretKey: string | undefined,
    protected readonly webhookSecret: string | undefined,
  ) {}

  abstract initiate(input: {
    paymentReference: string;
    amountMinor: MoneyMinor;
    currency: string;
    email: string;
    expiresAt: Date;
  }): Promise<PaymentInitiation>;

  async verifyWebhook(input: { signature: string; rawBody: Uint8Array }): Promise<boolean> {
    if (!this.webhookSecret) return false;
    const expected = createHmac("sha512", this.webhookSecret).update(input.rawBody).digest("hex");
    const left = Buffer.from(expected);
    const right = Buffer.from(input.signature);
    return left.length === right.length && timingSafeEqual(left, right);
  }

  protected requireSecret(): string {
    if (!this.secretKey) {
      throw new Error(`${this.name} is disabled because its server credential is not configured.`);
    }
    return this.secretKey;
  }
}

export class PaystackPaymentProvider extends HttpPaymentProvider {
  readonly name = "PAYSTACK" as const;

  async initiate(input: {
    paymentReference: string;
    amountMinor: MoneyMinor;
    currency: string;
    email: string;
    expiresAt: Date;
  }): Promise<PaymentInitiation> {
    const secret = this.requireSecret();
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        reference: input.paymentReference,
        amount: input.amountMinor.toString(),
        currency: input.currency,
        email: input.email,
      }),
    });
    if (!response.ok) throw new Error(`Paystack initiation failed with status ${response.status}.`);
    const payload = (await response.json()) as {
      data?: { authorization_url?: string; reference?: string };
    };
    if (!payload.data?.authorization_url || !payload.data.reference) {
      throw new Error("Paystack returned an incomplete initiation response.");
    }
    return {
      provider: this.name,
      providerReference: payload.data.reference,
      status: "PENDING",
      checkoutUrl: payload.data.authorization_url,
    };
  }
}

export class FlutterwavePaymentProvider extends HttpPaymentProvider {
  readonly name = "FLUTTERWAVE" as const;

  async initiate(input: {
    paymentReference: string;
    amountMinor: MoneyMinor;
    currency: string;
    email: string;
    expiresAt: Date;
  }): Promise<PaymentInitiation> {
    const secret = this.requireSecret();
    const response = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        tx_ref: input.paymentReference,
        amount: `${input.amountMinor / 100n}.${(input.amountMinor % 100n).toString().padStart(2, "0")}`,
        currency: input.currency,
        customer: { email: input.email },
      }),
    });
    if (!response.ok) {
      throw new Error(`Flutterwave initiation failed with status ${response.status}.`);
    }
    const payload = (await response.json()) as { data?: { link?: string } };
    if (!payload.data?.link)
      throw new Error("Flutterwave returned an incomplete initiation response.");
    return {
      provider: this.name,
      providerReference: input.paymentReference,
      status: "PENDING",
      checkoutUrl: payload.data.link,
    };
  }
}
