import { requireUser } from "@/server/auth";
import { getStore } from "@/server/store";
import { balanceOf } from "@/server/ledger/ledger";
import { PaymentError } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

/** Change country (and so wallet currency). Only allowed while the wallet is empty and nothing is pending. */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const country = b.country === "NG" ? "NG" : b.country === "GH" ? "GH" : null;
    if (!country) throw new PaymentError("INVALID_INPUT", "Choose a country.");
    const currency = country === "NG" ? "NGN" : "GHS";
    const updated = await getStore().update((db) => {
      const u = db.users[user.id];
      if (u.currency !== currency) {
        const pending = Object.values(db.payments).some((p) => p.userId === u.id && (p.status === "pending" || p.status === "processing"));
        if (balanceOf(db, u.id, u.currency) !== 0 || pending)
          throw new PaymentError("CONFLICT", "You can change country only when your balance is 0 and nothing is pending.", 409);
      }
      u.country = country;
      u.currency = currency;
      return { country: u.country, currency: u.currency };
    });
    return ok(updated);
  } catch (e) {
    return fail(e);
  }
}
