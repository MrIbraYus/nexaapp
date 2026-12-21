import { requireUser } from "@/server/auth";
import { getStore } from "@/server/store";
import { PaymentError } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

/** Save responsible-betting controls (date of birth, limits, break). */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const num = (v: unknown) => (v === "" || v == null ? undefined : Number(v));
    const dob = b.dob ? String(b.dob) : undefined;
    const dailyLimit = num(b.dailyLimit);
    const maxStake = num(b.maxStake);
    const days = num(b.breakDays);
    if (dob) {
      const d = new Date(dob);
      if (Number.isNaN(+d) || d > new Date()) throw new PaymentError("INVALID_INPUT", "Enter a valid date of birth.");
      if (Date.now() - +d < 18 * 365.25 * 86_400_000) throw new PaymentError("INVALID_INPUT", "You must be 18 or older.");
    }
    for (const v of [dailyLimit, maxStake, days]) if (v !== undefined && (!Number.isFinite(v) || v < 0)) throw new PaymentError("INVALID_INPUT", "Enter valid numbers.");
    const controls = await getStore().update((db) => {
      const u = db.users[user.id];
      const prev = u.controls ?? {};
      u.controls = {
        dob: dob ?? prev.dob,
        dailyLimit,
        maxStake,
        breakUntil: days ? new Date(Date.now() + days * 86_400_000).toISOString() : prev.breakUntil && new Date(prev.breakUntil) > new Date() ? prev.breakUntil : undefined,
      };
      return u.controls;
    });
    return ok(controls);
  } catch (e) {
    return fail(e);
  }
}
