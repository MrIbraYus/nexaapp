import { getLiveMatches, getUpcomingMatches } from "@/lib/fixtures";
import { ok, fail } from "@/server/http";

/** GET /api/matches?status=upcoming|live|all&league=<code> */
export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams;
    const status = q.get("status") ?? "upcoming";
    const league = q.get("league");
    const [up, live] = await Promise.all([status === "live" ? [] : getUpcomingMatches(), status === "upcoming" ? [] : getLiveMatches()]);
    const list = [...live, ...up].filter((m) => !league || m.leagueCode === league);
    return ok(list);
  } catch (e) {
    return fail(e);
  }
}
