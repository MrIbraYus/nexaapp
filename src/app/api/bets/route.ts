import { settleDueFor } from "@/server/virtuals/service";
import { requireUser } from "@/server/auth";
import { listBets, placeBet } from "@/server/bets/service";
import { fail, ok } from "@/server/http";

export async function GET() {
  try {
    const u = await requireUser();
    await settleDueFor(u.id);
    return ok(await listBets(u.id));
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = (await req.json().catch(() => ({}))) as { type?: "single" | "multiple"; stake?: number; selections?: { matchId: string; market: string; key: string; odds?: number }[] };
    const bets = await placeBet(user.id, { type: b.type as "single" | "multiple", stake: Number(b.stake), selections: Array.isArray(b.selections) ? b.selections : [] });
    return ok(bets, 201);
  } catch (e) {
    return fail(e);
  }
}
