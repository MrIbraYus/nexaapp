import type { LeagueTable, Match, StandingRow } from "@/lib/types";
import type { Feed } from "./providers";
import { supabaseHeaders, supabaseServiceKey } from "../supabase-rest";

/**
 * Football data from a Supabase project that already holds fixtures, teams, badges and results
 * (your football data tables). Read-only: BetVexa never writes to it.
 * Needs SUPABASE_URL and a key: SUPABASE_SERVICE_ROLE_KEY (preferred, reads without any grants) or SUPABASE_KEY.
 * Both stay on the server.
 */
const feedKey = () => supabaseServiceKey() || process.env.SUPABASE_KEY || "";
export const supabaseConfigured = () => !!(process.env.SUPABASE_URL && feedKey());

const NEUTRAL = 1650;
const ppgRating = (ppg: number) => Math.round(NEUTRAL + (ppg - 1.37) * 200);
const short = (n: string) => n.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "TBD";

async function rest<T>(path: string, rows = 1000): Promise<T[]> {
  const base = process.env.SUPABASE_URL!.replace(/\/$/, "");
  const r = await fetch(`${base}/rest/v1/${path}`, {
    headers: supabaseHeaders(feedKey(), { range: `0-${rows - 1}`, "range-unit": "items" }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`supabase responded ${r.status}`);
  return r.json();
}

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

type Team = { id: number; name: string; short_name: string | null; tla: string | null; badge: unknown };
type Fx = {
  id: number; kickoff_at: string; status: string;
  season: { competition: { id: number; code: string | null; name: string } } | { competition: { id: number; code: string | null; name: string } }[];
  home: Team | Team[]; away: Team | Team[];
  result: { ft_home: number; ft_away: number; ht_home: number | null; ht_away: number | null; is_final: boolean } | { ft_home: number; ft_away: number; ht_home: number | null; ht_away: number | null; is_final: boolean }[] | null;
};

const TEAM = "id,name,short_name,tla,badge:team_badges(source_url,override_url)";
const FX = `id,kickoff_at,status,season:seasons!inner(competition:competitions!inner(id,code,name)),home:teams!fixtures_home_team_id_fkey(${TEAM}),away:teams!fixtures_away_team_id_fkey(${TEAM}),result:match_results(ft_home,ft_away,ht_home,ht_away,is_final)`;

const crestOf = (t: Team) => {
  const b = one(t.badge as { source_url?: string | null; override_url?: string | null } | { source_url?: string | null; override_url?: string | null }[] | null);
  return b?.override_url || b?.source_url || undefined;
};
const nameOf = (t: Team) => (t.short_name && t.short_name.length >= 4 ? t.short_name : t.name);
export const sbCode = (c: { id: number; code: string | null }) => `sb-${c.code ?? c.id}`;

/** Points per game from this season's finished fixtures, used to rate teams for the model odds. */
async function seasonResults(): Promise<{ home: number; away: number; hg: number; ag: number }[]> {
  type R = { home_team_id: number; away_team_id: number; result: { ft_home: number; ft_away: number } | { ft_home: number; ft_away: number }[] | null };
  const rows = await rest<R>(
    "fixtures?select=home_team_id,away_team_id,result:match_results!inner(ft_home,ft_away),season:seasons!inner(is_current)&season.is_current=eq.true&status=in.(FT,AET,PEN,AWARDED)",
    5000,
  );
  return rows.flatMap((r) => {
    const x = one(r.result);
    return x ? [{ home: r.home_team_id, away: r.away_team_id, hg: x.ft_home, ag: x.ft_away }] : [];
  });
}

export async function supabaseMatches(from: Date, to: Date): Promise<Feed> {
  const [fx, results] = await Promise.all([
    rest<Fx>(`fixtures?select=${FX}&kickoff_at=gte.${from.toISOString()}&kickoff_at=lt.${to.toISOString()}&order=kickoff_at&season.competition.is_active=eq.true`, 600),
    seasonResults().catch(() => []),
  ]);
  const pts = new Map<number, { p: number; g: number }>();
  for (const r of results) {
    const h = r.hg > r.ag ? 3 : r.hg === r.ag ? 1 : 0;
    const a = r.ag > r.hg ? 3 : r.hg === r.ag ? 1 : 0;
    for (const [id, p] of [[r.home, h], [r.away, a]] as const) {
      const c = pts.get(id) ?? { p: 0, g: 0 };
      pts.set(id, { p: c.p + p, g: c.g + 1 });
    }
  }
  const rating = (id: number) => {
    const c = pts.get(id);
    return c && c.g >= 3 ? ppgRating(c.p / c.g) : NEUTRAL;
  };
  const matches: Match[] = [];
  for (const f of fx) {
    const status = f.status === "FT" || f.status === "AET" || f.status === "PEN" || f.status === "AWARDED" ? "FT" : f.status === "HT" ? "HT" : f.status === "LIVE" ? "LIVE" : f.status === "SCHEDULED" || f.status === "TIMED" ? "SCHEDULED" : null;
    if (!status) continue; // postponed, suspended, cancelled
    const comp = one(f.season)?.competition;
    const h = one(f.home), a = one(f.away), res = one(f.result);
    if (!comp || !h || !a) continue;
    matches.push({
      id: `sb${f.id}`, league: comp.name, leagueShort: comp.name,
      home: nameOf(h), away: nameOf(a), homeShort: h.tla || short(h.name), awayShort: a.tla || short(a.name),
      homeCrest: crestOf(h), awayCrest: crestOf(a), leagueCode: sbCode(comp),
      kickoff: f.kickoff_at, status,
      score: status !== "SCHEDULED" && res ? { home: res.ft_home, away: res.ft_away } : undefined,
      ht: res && res.ht_home != null && res.ht_away != null ? { home: res.ht_home, away: res.ht_away } : undefined,
      ratings: { home: rating(h.id), away: rating(a.id) },
    });
  }
  return { matches, ok: true };
}

/** Active competitions in the database. */
export async function supabaseLeagues(): Promise<{ code: string; name: string }[]> {
  const rows = await rest<{ id: number; code: string | null; name: string }>("competitions?select=id,code,name&is_active=eq.true&order=name", 200);
  return rows.map((c) => ({ code: sbCode(c), name: c.name }));
}

/** League table from this season's finished results. */
export async function supabaseTable(code: string, name: string): Promise<LeagueTable> {
  const key = code.slice(3);
  const comps = await rest<{ id: number; code: string | null }>(`competitions?select=id,code&${/^\d+$/.test(key) ? `id=eq.${key}` : `code=eq.${encodeURIComponent(key)}`}`, 1);
  if (!comps[0]) return { code, name, rows: [] };
  const fx = await rest<Fx>(`fixtures?select=${FX}&season.is_current=eq.true&season.competition_id=eq.${comps[0].id}`, 2000);
  const t = new Map<number, StandingRow & { _id: number }>();
  const row = (x: Team) => {
    let r = t.get(x.id);
    if (!r) t.set(x.id, (r = { _id: x.id, pos: 0, teamId: String(x.id), team: nameOf(x), short: x.tla || short(x.name), crest: crestOf(x), played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 }));
    return r;
  };
  for (const f of fx) {
    const h = one(f.home), a = one(f.away), res = one(f.result);
    if (!h || !a) continue;
    const hr = row(h), ar = row(a);
    if (!res || !["FT", "AET", "PEN", "AWARDED"].includes(f.status)) continue;
    hr.played++; ar.played++;
    hr.gf += res.ft_home; hr.ga += res.ft_away; ar.gf += res.ft_away; ar.ga += res.ft_home;
    if (res.ft_home > res.ft_away) { hr.won++; ar.lost++; hr.points += 3; }
    else if (res.ft_home < res.ft_away) { ar.won++; hr.lost++; ar.points += 3; }
    else { hr.drawn++; ar.drawn++; hr.points++; ar.points++; }
  }
  const rows = [...t.values()].map((r) => ({ ...r, gd: r.gf - r.ga })).sort((x, y) => y.points - x.points || y.gd - x.gd || y.gf - x.gf || x.team.localeCompare(y.team));
  rows.forEach((r, i) => (r.pos = i + 1));
  return { code, name, rows: rows.map(({ _id, ...r }) => (void _id, r)) };
}
