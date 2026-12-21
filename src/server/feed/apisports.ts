import type { Match } from "@/lib/types";
import { loadSnapshot, saveSnapshot } from "./snapshot";

/**
 * Basketball and volleyball fixtures and results from API-Sports.
 * The free plan allows 100 requests a day (shared by both sports) and only serves yesterday, today and tomorrow,
 * with no standings or odds. So:
 *  - 3 requests per sport every 2 hours (72 a day for both), with a shared daily counter that stops before the limit;
 *  - team strength is learned here, Elo style, from every finished game the feed shows us. Teams start equal and the
 *    ratings sharpen as results accumulate, so early prices are close to even and improve over days.
 */
export type TeamSport = "basketball" | "volleyball";

const HOST: Record<TeamSport, string> = { basketball: "https://v1.basketball.api-sports.io", volleyball: "https://v1.volleyball.api-sports.io" };
const PREFIX: Record<TeamSport, string> = { basketball: "bk", volleyball: "vb" };
const DAILY_BUDGET = 92;
const FIXTURE_TTL = 120 * 60_000;
const BASE = 1500;

type Learned = { r: Record<string, [number, number]>; seen: string[]; tot: Record<string, [number, number]> };
type State = { at: number; matches: Match[]; learned?: Learned };
const g = globalThis as unknown as { __aps?: { day: string; used: number; sports: Partial<Record<TeamSport, State>> } };
const root = () => (g.__aps ??= { day: "", used: 0, sports: {} });

async function call(sport: TeamSport, key: string, path: string) {
  const s = root();
  const today = new Date().toISOString().slice(0, 10);
  if (s.day !== today) Object.assign(s, { day: today, used: 0 });
  if (s.used >= DAILY_BUDGET) throw new Error("API-Sports daily request budget reached");
  s.used++;
  const r = await fetch(`${HOST[sport]}${path}`, { headers: { "x-apisports-key": key }, cache: "no-store", signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`API-Sports responded ${r.status}`);
  const j = await r.json();
  const errs = j.errors && (Array.isArray(j.errors) ? j.errors : Object.values(j.errors));
  if (errs?.length) throw new Error(`API-Sports: ${String(errs[0])}`);
  return j.response as any[];
}

const short = (n: string) => n.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "TBD";
const phi = (z: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2); const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2); return 0.5 * (1 + (z >= 0 ? e : -e)); };

/** Status and score of a game, per sport. Returns null for games we do not offer (postponed, cancelled, awarded...). */
function read(sport: TeamSport, x: any): { status: Match["status"]; score?: { home: number; away: number } } | null {
  const code = String(x.status?.short ?? "");
  if (sport === "basketball") {
    const status = code === "NS" ? "SCHEDULED" : code === "HT" ? "HT" : ["Q1", "Q2", "Q3", "Q4", "OT", "BT"].includes(code) ? "LIVE" : code === "FT" || code === "AOT" ? "FT" : null;
    const hs = x.scores?.home?.total, as = x.scores?.away?.total;
    return status ? { status, score: status !== "SCHEDULED" && hs != null && as != null ? { home: hs, away: as } : undefined } : null;
  }
  // volleyball: the score is sets won
  const status = code === "NS" ? "SCHEDULED" : ["S1", "S2", "S3", "S4", "S5"].includes(code) ? "LIVE" : code === "FT" ? "FT" : null;
  const hs = x.scores?.home, as = x.scores?.away;
  return status ? { status, score: status !== "SCHEDULED" && hs != null && as != null ? { home: hs, away: as } : undefined } : null;
}

/** Update team ratings (and league scoring averages) from finished games we have not counted yet. */
function learn(sport: TeamSport, L: Learned, games: any[]) {
  const seen = new Set(L.seen);
  let changed = false;
  for (const x of games) {
    const res = read(sport, x);
    if (res?.status !== "FT" || !res.score || seen.has(String(x.id))) continue;
    const { home: hs, away: as } = res.score;
    if (hs === as) continue;
    const h = (L.r[x.teams.home.id] ??= [BASE, 0]), a = (L.r[x.teams.away.id] ??= [BASE, 0]);
    let d: number;
    if (sport === "basketball") {
      d = 40 * (1 + Math.min(Math.abs(hs - as), 25) / 25) * ((hs > as ? 1 : 0) - phi(((h[0] - a[0]) * 0.03 + 2.5) / 12));
      const t = (L.tot[x.league?.id] ??= [0, 0]);
      t[0] += hs + as; t[1]++;
    } else {
      d = 32 * (0.8 + 0.1 * Math.abs(hs - as)) * ((hs > as ? 1 : 0) - 1 / (1 + Math.pow(10, -(h[0] - a[0] + 30) / 400)));
    }
    h[0] += d; a[0] -= d; h[1]++; a[1]++;
    seen.add(String(x.id));
    changed = true;
  }
  L.seen = [...seen].slice(-3000);
  return changed;
}

export async function apiSportsMatches(sport: TeamSport, key: string): Promise<Match[]> {
  const s = (root().sports[sport] ??= { at: 0, matches: [] });
  if (s.matches.length && Date.now() - s.at < FIXTURE_TTL) return s.matches;
  const days = [-1, 0, 1].map((d) => new Date(Date.now() + d * 86400_000).toISOString().slice(0, 10));
  const games: any[] = [];
  let failed: unknown;
  for (const d of days) {
    try {
      games.push(...(await call(sport, key, `/games?date=${d}`)));
    } catch (e) {
      failed = e;
      break;
    }
  }
  if (!games.length && failed) {
    // The API failed (timeout, limit, outage). Keep showing the last good list instead of an empty page, and retry in 10 minutes.
    s.at = Date.now() - FIXTURE_TTL + 10 * 60_000;
    const old = s.matches.length ? s.matches : (await loadSnapshot<Match[]>(`${PREFIX[sport]}-matches`)) ?? [];
    const keep = old.filter((m) => new Date(m.kickoff).getTime() > Date.now() - 36 * 3600_000);
    if (keep.length) { s.matches = keep; return keep; }
    throw failed;
  }
  const L = (s.learned ??= (await loadSnapshot<Learned>(`${PREFIX[sport]}-learned`)) ?? { r: {}, seen: [], tot: {} });
  if (learn(sport, L, games)) void saveSnapshot(`${PREFIX[sport]}-learned`, L);

  const matches: Match[] = [];
  for (const x of games) {
    const res = read(sport, x);
    const lg = typeof x.league === "string" ? { name: x.league, id: x.league } : x.league;
    if (!res || !x.teams?.home?.name || !x.teams?.away?.name) continue;
    const h = L.r[x.teams.home.id], a = L.r[x.teams.away.id];
    const lt = L.tot[lg?.id];
    matches.push({
      id: `${PREFIX[sport]}${x.id}`, sport, league: lg?.name ?? sport, leagueShort: lg?.name ?? sport, leagueCode: String(lg?.id ?? ""),
      home: x.teams.home.name, away: x.teams.away.name, homeShort: short(x.teams.home.name), awayShort: short(x.teams.away.name),
      homeCrest: x.teams.home.logo || undefined, awayCrest: x.teams.away.logo || undefined,
      kickoff: new Date(x.date).toISOString(), status: res.status, score: res.score,
      ht: { home: 0, away: 0 }, // no half-time markets; lets the shared settler run
      ratings: { home: Math.round(h?.[0] ?? BASE), away: Math.round(a?.[0] ?? BASE) },
      total: sport === "basketball" && lt && lt[1] >= 3 ? lt[0] / lt[1] : undefined, // league average points so far
    });
  }
  s.matches = matches;
  s.at = Date.now();
  if (matches.length) void saveSnapshot(`${PREFIX[sport]}-matches`, matches);
  return matches;
}
