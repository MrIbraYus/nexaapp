import type { Match } from "@/lib/types";

/** Providers return plain matches; ratings start at a neutral value and are refined from league tables. */
export type Feed = { matches: Match[]; ok: boolean; note?: string };

const NEUTRAL = 1650;
const ppgRating = (ppg: number) => Math.round(NEUTRAL + (ppg - 1.37) * 200);
const short = (name: string) => name.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "TBD";
const nice = (shortName: string | null, full: string) => (shortName && shortName.length >= 4 ? shortName : full);

async function getJson(url: string, headers: Record<string, string> = {}) {
  const r = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`${new URL(url).host} responded ${r.status}`);
  return r.json();
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/* ------------------------------------------------------------ football-data.org */

const FD = "https://api.football-data.org/v4";
const FD_LEAGUE: Record<string, string> = {
  PL: "English Premier League", ELC: "English Championship", BL1: "German Bundesliga", SA: "Italian Serie A", PD: "Spanish LALIGA",
  FL1: "French Ligue 1", DED: "Dutch Eredivisie", PPL: "Portuguese Primeira Liga", CL: "UEFA Champions League", BSA: "Brazilian Serie A", WC: "FIFA World Cup", EC: "European Championship",
};
const FD_SHORT: Record<string, string> = { PL: "Premier League", BL1: "German Bundesliga", SA: "Italian Serie A", PD: "Spanish LALIGA", FL1: "French Ligue 1", DED: "Dutch Eredivisie", PPL: "Primeira Liga", CL: "Champions League", ELC: "Championship", BSA: "Brasileirão", WC: "World Cup", EC: "Euros" };
const ratingCache = new Map<string, { at: number; byTeam: Map<number, number> }>();

async function fdRatings(token: string, code: string) {
  const hit = ratingCache.get(code);
  if (hit && Date.now() - hit.at < 12 * 3600_000) return hit.byTeam;
  const byTeam = new Map<number, number>();
  try {
    const j = await getJson(`${FD}/competitions/${code}/standings`, { "X-Auth-Token": token });
    const rows = (j.standings?.find((s: { type: string }) => s.type === "TOTAL") ?? j.standings?.[0])?.table ?? [];
    for (const r of rows) if (r.playedGames >= 3) byTeam.set(r.team.id, ppgRating(r.points / r.playedGames));
  } catch {
    /* keep neutral ratings; retried after the cache window */
  }
  ratingCache.set(code, { at: Date.now() - (byTeam.size ? 0 : 11 * 3600_000), byTeam });
  return byTeam;
}

export async function footballData(token: string, from: Date, to: Date): Promise<Feed> {
  const j = await getJson(`${FD}/matches?dateFrom=${isoDay(from)}&dateTo=${isoDay(to)}`, { "X-Auth-Token": token });
  const codes = [...new Set<string>((j.matches ?? []).map((m: { competition: { code: string } }) => m.competition.code))].filter((c) => FD_LEAGUE[c]).slice(0, 9);
  const ratings = new Map<string, Map<number, number>>();
  for (const c of codes) ratings.set(c, await fdRatings(token, c));
  const matches: Match[] = [];
  for (const m of j.matches ?? []) {
    const code = m.competition?.code as string;
    if (!FD_LEAGUE[code]) continue;
    const st = m.status as string;
    const status = st === "FINISHED" || st === "AWARDED" ? "FT" : st === "PAUSED" ? "HT" : st === "IN_PLAY" || st === "LIVE" ? "LIVE" : st === "SCHEDULED" || st === "TIMED" ? "SCHEDULED" : null;
    if (!status) continue; // postponed, suspended, cancelled
    const sc = m.score ?? {};
    const reg = sc.duration && sc.duration !== "REGULAR" ? sc.regularTime : sc.fullTime;
    const ft = status === "SCHEDULED" ? undefined : reg?.home != null ? { home: reg.home, away: reg.away } : undefined;
    const ht = sc.halfTime?.home != null ? { home: sc.halfTime.home, away: sc.halfTime.away } : undefined;
    const rt = ratings.get(code);
    matches.push({
      id: `fd${m.id}`, league: FD_LEAGUE[code], leagueShort: FD_SHORT[code] ?? FD_LEAGUE[code],
      home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name,
      homeShort: m.homeTeam.tla || short(m.homeTeam.name), awayShort: m.awayTeam.tla || short(m.awayTeam.name),
      homeCrest: m.homeTeam.crest, awayCrest: m.awayTeam.crest, leagueCode: code,
      kickoff: m.utcDate, status, score: ft, ht,
      ratings: { home: rt?.get(m.homeTeam.id) ?? NEUTRAL, away: rt?.get(m.awayTeam.id) ?? NEUTRAL },
    });
  }
  return { matches, ok: true };
}

/* ------------------------------------------------------------------ OpenLigaDB */

const OL = "https://api.openligadb.de";
const OL_LEAGUES = [{ code: "bl1", name: "German Bundesliga" }, { code: "bl2", name: "German 2. Bundesliga" }];

export async function openLiga(from: Date, to: Date): Promise<Feed> {
  const now = new Date();
  const season = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const matches: Match[] = [];
  for (const lg of OL_LEAGUES) {
    const [data, table] = await Promise.all([getJson(`${OL}/getmatchdata/${lg.code}/${season}`), getJson(`${OL}/getbltable/${lg.code}/${season}`).catch(() => [])]);
    const rating = new Map<number, number>();
    for (const r of table as { teamInfoId: number; points: number; matches: number }[]) if (r.matches >= 3) rating.set(r.teamInfoId, ppgRating(r.points / r.matches));
    for (const m of data as any[]) {
      const ko = new Date(m.matchDateTimeUTC ?? m.matchDateTime + "Z");
      if (ko < from || ko > to) continue;
      const res = (kind: string) => (m.matchResults as any[]).find((r) => r.resultTypeKind === kind);
      const end = res("After90Minutes") ?? (m.matchResults as any[]).find((r) => r.resultName === "Endergebnis");
      const half = res("HalfTime");
      const status = m.matchIsFinished ? "FT" : ko.getTime() <= Date.now() ? "LIVE" : "SCHEDULED";
      const goals = (m.goals as any[]) ?? [];
      const last = goals[goals.length - 1];
      const score = status === "SCHEDULED" ? undefined : end ? { home: end.pointsTeam1, away: end.pointsTeam2 } : last ? { home: last.scoreTeam1, away: last.scoreTeam2 } : { home: 0, away: 0 };
      matches.push({
        id: `ol${m.matchID}`, league: lg.name, leagueShort: lg.name,
        home: nice(m.team1.shortName, m.team1.teamName), away: nice(m.team2.shortName, m.team2.teamName),
        homeShort: short(nice(m.team1.shortName, m.team1.teamName)), awayShort: short(nice(m.team2.shortName, m.team2.teamName)),
        homeCrest: m.team1.teamIconUrl || undefined, awayCrest: m.team2.teamIconUrl || undefined, leagueCode: lg.code,
        kickoff: ko.toISOString(), status, score, ht: half ? { home: half.pointsTeam1, away: half.pointsTeam2 } : undefined,
        ratings: { home: rating.get(m.team1.teamId) ?? NEUTRAL, away: rating.get(m.team2.teamId) ?? NEUTRAL },
      });
    }
  }
  return { matches, ok: true };
}

/* ------------------------------------------------------------------ tables */

import type { LeagueTable, StandingRow } from "@/lib/types";

export const LEAGUES: { code: string; name: string; source: "ol" | "fd" | "espn" }[] = [
  { code: "espn-usa.1", name: "Major League Soccer", source: "espn" },
  { code: "bl1", name: "German Bundesliga", source: "ol" },
  { code: "bl2", name: "German 2. Bundesliga", source: "ol" },
  ...Object.entries(FD_LEAGUE).map(([code, name]) => ({ code: `fd-${code}`, name, source: "fd" as const })),
];

export async function openLigaTable(code: string, name: string): Promise<LeagueTable> {
  const now = new Date();
  const season = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const t = (await getJson(`${OL}/getbltable/${code}/${season}`)) as any[];
  const rows: StandingRow[] = t.map((r, i) => ({
    pos: i + 1, teamId: String(r.teamInfoId), team: nice(r.shortName, r.teamName), short: short(nice(r.shortName, r.teamName)), crest: r.teamIconUrl || undefined,
    played: r.matches, won: r.won, drawn: r.draw, lost: r.lost, gf: r.goals, ga: r.opponentGoals, gd: r.goalDiff, points: r.points,
  }));
  return { code, name, rows };
}

/** Major League Soccer from ESPN's public standings feed (no key): both conferences merged into one table. */
export async function espnTable(code: string, name: string): Promise<LeagueTable> {
  const j = await getJson(`https://site.api.espn.com/apis/v2/sports/soccer/${code.replace("espn-", "")}/standings`);
  const rows: StandingRow[] = [];
  for (const c of j.children ?? []) {
    for (const e of c.standings?.entries ?? []) {
      const s = Object.fromEntries((e.stats ?? []).map((x: { name: string; value?: number }) => [x.name, Number(x.value ?? 0)]));
      rows.push({
        pos: 0, teamId: String(e.team.id), team: e.team.displayName ?? e.team.name, short: e.team.abbreviation || short(e.team.displayName ?? ""), crest: e.team.logos?.[0]?.href,
        played: s.gamesPlayed ?? 0, won: s.wins ?? 0, drawn: s.ties ?? 0, lost: s.losses ?? 0, gf: s.pointsFor ?? 0, ga: s.pointsAgainst ?? 0, gd: s.pointDifferential ?? 0, points: s.points ?? 0,
      });
    }
  }
  rows.sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf);
  rows.forEach((r, i) => (r.pos = i + 1));
  return { code, name, rows };
}

export async function footballDataTable(token: string, fdCode: string, name: string): Promise<LeagueTable> {
  const j = await getJson(`${FD}/competitions/${fdCode}/standings`, { "X-Auth-Token": token });
  const tbl = (j.standings?.find((s: { type: string }) => s.type === "TOTAL") ?? j.standings?.[0])?.table ?? [];
  const rows: StandingRow[] = tbl.map((r: any) => ({
    pos: r.position, teamId: String(r.team.id), team: r.team.shortName || r.team.name, short: r.team.tla || short(r.team.name), crest: r.team.crest,
    played: r.playedGames, won: r.won, drawn: r.draw, lost: r.lost, gf: r.goalsFor, ga: r.goalsAgainst, gd: r.goalDifference, points: r.points,
  }));
  return { code: `fd-${fdCode}`, name, rows };
}
