import { envReport } from "@/server/env";
import { ok } from "@/server/http";
import { feedMatches } from "@/server/feed";

export const dynamic = "force-dynamic";

/** GET /api/health: which settings are in place (names only, no values) and what the match feed returned. */
export async function GET() {
  const f = await feedMatches().catch((e) => ({ matches: [], sources: [] as string[], errors: [String(e?.message ?? e)] }));
  const feed = {
    matches: f.matches.length,
    sources: f.sources,
    errors: f.errors,
    configured: { supabase: !!(process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY)), footballData: !!process.env.FOOTBALL_DATA_ORG_TOKEN, apiSports: !!process.env.APISPORTS_KEY, openLiga: process.env.OPENLIGADB !== "false" },
  };
  return ok({ ...envReport(), feed });
}
