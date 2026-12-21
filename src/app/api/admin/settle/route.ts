import { requireUser } from "@/server/auth";
import { settleMatch } from "@/server/bets/service";
import { PaymentError } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

/** Operator records a final result; open bets on that match are settled and paid. Admin only (ADMIN_EMAIL). */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "admin") throw new PaymentError("UNAUTHORIZED", "Admins only.", 403);
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const n = (v: unknown) => {
      const x = Number(v);
      if (!Number.isInteger(x) || x < 0 || x > 30) throw new PaymentError("INVALID_INPUT", "Scores must be whole numbers.");
      return x;
    };
    if (!b.matchId) throw new PaymentError("INVALID_INPUT", "matchId is required.");
    return ok(await settleMatch(String(b.matchId), { home: n(b.home), away: n(b.away), htHome: n(b.htHome), htAway: n(b.htAway) }));
  } catch (e) {
    return fail(e);
  }
}
