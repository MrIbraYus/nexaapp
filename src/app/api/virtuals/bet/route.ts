import { requireUser } from "@/server/auth";
import { placeRoundBet, type RoundBetInput } from "@/server/virtuals/service";
import { fail, ok } from "@/server/http";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = (await req.json().catch(() => ({}))) as Partial<RoundBetInput>;
    return ok(await placeRoundBet(user.id, { slug: String(b.slug), round: Number(b.round), type: b.type as "single" | "multiple", stake: Number(b.stake), selections: Array.isArray(b.selections) ? b.selections : [] }), 201);
  } catch (e) {
    return fail(e);
  }
}
