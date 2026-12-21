import { recentWinners } from "@/server/bets/winners";
import { ok } from "@/server/http";

/** GET /api/winners — latest real wins, player masked. */
export async function GET() {
  return ok(await recentWinners());
}
