import { requireUser } from "@/server/auth";
import { verifyPayment } from "@/server/payments/service";
import { fail, ok } from "@/server/http";

export const dynamic = "force-dynamic";

/** GET /api/payments/verify?reference=VX-...: asks Paystack what happened (the browser's word is never trusted) and returns the payment. */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const reference = new URL(req.url).searchParams.get("reference") ?? "";
    const p = await verifyPayment(reference, user.id);
    return ok({ status: p.status, reference: p.reference, failureReason: p.failureReason });
  } catch (e) {
    return fail(e);
  }
}
