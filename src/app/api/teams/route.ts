import { availableLeagues, getTable } from "@/server/feed/tables";
import { ok } from "@/server/http";

/** GET /api/teams?league=<code>&q=<search> — team names, short codes and crests for a league. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const code = sp.get("league") ?? (await availableLeagues())[0]?.code;
  const t = code ? await getTable(code) : null;
  if (!t) return Response.json({ ok: false, error: { code: "NOT_FOUND", message: "That league is not available." } }, { status: 404 });
  const q = (sp.get("q") ?? "").trim().toLowerCase();
  const teams = t.rows.filter((r) => !q || r.team.toLowerCase().includes(q)).map((r) => ({ id: r.teamId, name: r.team, short: r.short, crest: r.crest, league: t.name, leagueCode: t.code }));
  return ok({ league: { code: t.code, name: t.name }, teams });
}
