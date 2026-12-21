import { paystackProvider, paystackEnabled } from "./providers/paystack";
import { PaymentError, type PaymentProvider } from "./types";

/** Paystack is the only provider. Available once PAYSTACK_SECRET_KEY is set. */
export function getProvider(_id?: string): PaymentProvider {
  if (!paystackEnabled())
    throw new PaymentError("PROVIDER_DISABLED", "Payments are not configured yet. Please try again later.", 503);
  return paystackProvider;
}
