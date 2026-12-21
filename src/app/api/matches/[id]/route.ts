import { getMatchById } from "@/lib/fixtures";
import { catalog, modelStats } from "@/lib/odds";
import { ok } from "@/server/http";

/** GET /api/matches/:id — the match with its teams, crests, score and current markets. */
export async function GET(_req: Request, ctx: RouteContext<"/api/matches/[id]">) {
  const { id } = await ctx.params;
  const m = await getMatchById(id);
  if (!m) return Response.json({ ok: false, error: { code: "NOT_FOUND", message: "Match not found." } }, { status: 404 });
  return ok({ match: m, markets: catalog(m), stats: modelStats(m) });
}
