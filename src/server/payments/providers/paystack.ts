import { createHmac, timingSafeEqual } from "node:crypto";
import { PaymentError, type PaymentProvider, type PaymentStatus, type ProviderResult } from "../types";

/**
 * PAYSTACK — deposits (hosted checkout: card, mobile money, bank transfer).
 *
 * Live as soon as PAYSTACK_SECRET_KEY is set (use an sk_test_ key to try it, sk_live_ for real money).
 * Licensing and Paystack's approval of your business are the operator's responsibility.
 *
 * Deposits: initialize -> user pays on Paystack -> redirect to /deposit/callback -> verify() (and the webhook).
 * The ledger is credited only after Paystack confirms the charge and the amount matches.
 * Withdrawals: Ghana mobile money transfers (recipient + transfer). Funds are held first, then released
 * back if the transfer fails or is reversed. Needs transfers enabled on the Paystack account and OTP
 * confirmation turned off for API transfers (Settings > Preferences). Nigeria bank payouts are not built.
 */
const API = "https://api.paystack.co";

const secret = () => process.env.PAYSTACK_SECRET_KEY ?? "";
const appUrl = () => (process.env.APP_URL ?? "http://localhost:3100").replace(/\/$/, "");

export const paystackEnabled = () => !!process.env.PAYSTACK_SECRET_KEY;

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: { authorization: `Bearer ${secret()}`, "content-type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status) throw new Error(json?.message || `Paystack error ${res.status}`);
  return json.data as T;
}

const BANK_CODE: Record<string, string> = { MTN: "MTN", Telecel: "VOD", AirtelTigo: "ATL" };

const mapStatus = (s: string): PaymentStatus =>
  s === "success" ? "succeeded" : s === "failed" || s === "abandoned" || s === "reversed" ? "failed" : "processing";

type Tx = { status: string; reference: string; amount: number; currency: string; gateway_response?: string };

const fromTx = (t: Tx): ProviderResult => ({
  status: mapStatus(t.status),
  providerRef: t.reference,
  nextAction: { type: "none" },
  failureReason: mapStatus(t.status) === "failed" ? t.gateway_response || "Payment was not completed" : undefined,
  amount: t.amount,
  currency: t.currency,
});

export const paystackProvider: PaymentProvider = {
  id: "paystack",
  name: "Paystack",
  mode: "live",
  supports: (method, direction, currency) => (direction === "deposit" ? true : method === "mobile_money" && currency === "GHS"),

  async initiateDeposit(input): Promise<ProviderResult> {
    if (!input.email) throw new PaymentError("UNSUPPORTED", "An email address is needed for checkout.");
    const data = await call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        amount: input.amount, // minor units (pesewas / kobo)
        currency: input.currency,
        reference: input.reference,
        callback_url: `${(input.returnBase ?? appUrl()).replace(/\/$/, "")}/deposit/callback`,
        metadata: { paymentId: input.paymentId, userId: input.userId },
      }),
    });
    return {
      status: "processing",
      providerRef: data.reference,
      nextAction: { type: "redirect", url: data.authorization_url, accessCode: data.access_code },
    };
  },

  async initiateWithdrawal(input): Promise<ProviderResult> {
    const bank = BANK_CODE[input.network ?? "MTN"];
    if (input.currency !== "GHS" || !bank || !input.phone)
      throw new PaymentError("UNSUPPORTED", "Enter a Ghana mobile money network and number.");
    const rcpt = await call<{ recipient_code: string }>("/transferrecipient", {
      method: "POST",
      body: JSON.stringify({
        type: "mobile_money",
        name: input.name || "BetVexa player",
        account_number: input.phone.replace(/\s+/g, ""),
        bank_code: bank,
        currency: "GHS",
      }),
    });
    const t = await call<Tx>("/transfer", {
      method: "POST",
      body: JSON.stringify({
        source: "balance",
        amount: input.amount,
        currency: "GHS",
        recipient: rcpt.recipient_code,
        reference: input.reference,
        reason: "BetVexa withdrawal",
      }),
    });
    return { ...fromTx({ ...t, reference: t.reference || input.reference }), providerRef: input.reference };
  },

  async verify(providerRef): Promise<ProviderResult> {
    return fromTx(await call<Tx>(`/transaction/verify/${encodeURIComponent(providerRef)}`));
  },

  async parseWebhook(headers, rawBody) {
    const sig = headers.get("x-paystack-signature") ?? "";
    const expected = createHmac("sha512", secret()).update(rawBody).digest("hex");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new PaymentError("UNSUPPORTED", "Invalid signature.", 401);

    const evt = JSON.parse(rawBody) as { event: string; data: Tx };
    if (!["charge.success", "charge.failed", "transfer.success", "transfer.failed", "transfer.reversed"].includes(evt.event)) return null;
    const r = fromTx(evt.data);
    return { providerRef: r.providerRef, status: r.status, failureReason: r.failureReason, amount: r.amount, currency: r.currency, raw: evt };
  },
};
