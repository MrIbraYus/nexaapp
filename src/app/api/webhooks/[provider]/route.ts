import { getProvider } from "@/server/payments/registry";
import { applyProviderEvent } from "@/server/payments/service";
import { PaymentError, type ProviderId } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

/**
 * Provider webhooks land here. The adapter verifies the signature; only then do we touch the ledger.
 * With Paystack switched off this returns 503 and does nothing.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/webhooks/[provider]">) {
  try {
    const { provider } = await ctx.params;
    if (provider !== "paystack") throw new PaymentError("NOT_FOUND", "Unknown provider.", 404);
    const adapter = getProvider(provider as ProviderId); // throws PROVIDER_DISABLED when off
    const raw = await req.text();
    const event = await adapter.parseWebhook(req.headers, raw);
    if (!event) return ok({ ignored: true });
    await applyProviderEvent(event.providerRef, event.status, event.failureReason, event.amount, event.currency);
    return ok({ received: true });
  } catch (e) {
    return fail(e);
  }
}
