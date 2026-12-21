import { bookSlip } from "@/server/bets/service";
import { fail, ok } from "@/server/http";

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as { selections?: { matchId: string; market: string; key: string }[] };
    return ok(await bookSlip(Array.isArray(b.selections) ? b.selections : []), 201);
  } catch (e) {
    return fail(e);
  }
}
