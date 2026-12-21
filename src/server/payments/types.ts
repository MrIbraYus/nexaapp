/**
 * Payment architecture — shared types.
 *
 * Layers (each only talks to the one below it):
 *   API routes / pages  ->  PaymentService  ->  PaymentProvider (paystack)  +  Ledger  ->  Store
 *
 * Money is always an integer in MINOR units (pesewas / kobo) to avoid float errors.
 */

export type Currency = "GHS" | "NGN";
export type ProviderId = "paystack";
export type Direction = "deposit" | "withdrawal";
export type PaymentMethod = "mobile_money" | "card" | "bank_transfer";

/** Payment state machine: pending -> processing -> succeeded | failed | cancelled. Terminal states never change. */
export type PaymentStatus = "pending" | "processing" | "succeeded" | "failed" | "cancelled";

export type NextAction =
  | { type: "none" }
  | { type: "approve_on_phone"; message: string }
  | { type: "redirect"; url: string; accessCode?: string }
  | { type: "otp"; message: string };

export type ProviderResult = {
  status: PaymentStatus;
  providerRef: string;
  nextAction: NextAction;
  failureReason?: string;
  /** Amount the provider says it collected (minor units); checked against the payment. */
  amount?: number;
  currency?: string;
};

export type DepositInput = {
  paymentId: string;
  reference: string;
  userId: string;
  currency: Currency;
  amount: number; // minor units
  method: PaymentMethod;
  phone?: string;
  network?: string;
  email?: string;
  name?: string;
  returnBase?: string; // where Paystack sends the customer back (dev only; production always uses APP_URL)
};

export type WithdrawalInput = DepositInput & { destination?: string };

/** A verified, provider-agnostic webhook event. */
export type WebhookEvent = {
  providerRef: string;
  status: PaymentStatus;
  failureReason?: string;
  amount?: number;
  currency?: string;
  raw?: unknown;
};

export interface PaymentProvider {
  readonly id: ProviderId;
  readonly name: string;
    readonly mode: "live";
  supports(method: PaymentMethod, direction: Direction, currency: Currency): boolean;
  initiateDeposit(input: DepositInput): Promise<ProviderResult>;
  initiateWithdrawal(input: WithdrawalInput): Promise<ProviderResult>;
  /** Re-check a payment with the provider (used by polling and reconciliation). */
  verify(providerRef: string): Promise<ProviderResult>;
  /** Verify the signature and translate a webhook. Return null for events we ignore. */
  parseWebhook(headers: Headers, rawBody: string): Promise<WebhookEvent | null>;
}

export type PaymentRecord = {
  id: string;
  reference: string; // VX-000123, shown to the user
  userId: string;
  direction: Direction;
  provider: ProviderId;
  method: PaymentMethod;
  currency: Currency;
  amount: number;
  fee: number;
  status: PaymentStatus;
  providerRef?: string;
  idempotencyKey: string;
  failureReason?: string;
  nextAction?: NextAction;
  meta?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
};

export class PaymentError extends Error {
  constructor(
    public code:
      | "INVALID_AMOUNT"
      | "BELOW_MIN"
      | "ABOVE_MAX"
      | "INSUFFICIENT_FUNDS"
      | "UNSUPPORTED"
      | "PROVIDER_DISABLED"
      | "NOT_FOUND"
      | "BAD_STATE"
      | "LIMIT_REACHED"
      | "UNAUTHORIZED"
      | "INVALID_INPUT"
      | "CONFLICT"
      | "RATE_LIMITED"
      | "ODDS_CHANGED"
      | "SUSPENDED"
      | "BETTING_BLOCKED",
    message: string,
    public status = 400,
    public data?: unknown,
  ) {
    super(message);
  }
}
