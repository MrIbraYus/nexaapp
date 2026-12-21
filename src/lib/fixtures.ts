import type { Match } from "./types";

/**
 * Fixture provider.
 * Today this returns a small built-in sample so the UI can be built and reviewed.
 * It will be replaced by the football data feed (football-data.org / API-Football adapters)
 * behind the same `getMatches()` signature.
 */
const today = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

const sampleUpcoming: Match[] = [
  { id: "79200", league: "English Premier League", leagueShort: "Premier League", home: "Liverpool", away: "Tottenham Hotspur", homeShort: "LIV", awayShort: "TOT", kickoff: today(17, 30), status: "SCHEDULED", hot: true, bestOdds: true, ratings: { home: 1840, away: 1700 } },
  { id: "75044", league: "Italian Serie A", leagueShort: "Italian Serie A", home: "AC Milan", away: "Como", homeShort: "MIL", awayShort: "COM", kickoff: today(17, 0), status: "SCHEDULED", bestOdds: true, ratings: { home: 1780, away: 1590 } },
  { id: "78913", league: "Belgian Pro League", leagueShort: "Belgian Pro League", home: "Cercle Brugge", away: "Zulte-Waregem", homeShort: "CBK", awayShort: "ZUL", kickoff: today(17, 15), status: "SCHEDULED", bestOdds: true, ratings: { home: 1620, away: 1580 } },
  { id: "82760", league: "Spanish LALIGA", leagueShort: "Spanish LALIGA", home: "Osasuna", away: "Villarreal", homeShort: "OSA", awayShort: "VIL", kickoff: today(17, 30), status: "SCHEDULED", bestOdds: true, ratings: { home: 1620, away: 1730 } },
  { id: "84699", league: "German Bundesliga", leagueShort: "German Bundesliga", home: "RB Leipzig", away: "Borussia Dortmund", homeShort: "RBL", awayShort: "DOR", kickoff: today(17, 30), status: "SCHEDULED", bestOdds: true, ratings: { home: 1770, away: 1775 } },
  { id: "75508", league: "Dutch Eredivisie", leagueShort: "Dutch Eredivisie", home: "Fortuna Sittard", away: "Sparta Rotterdam", homeShort: "FOR", awayShort: "SPA", kickoff: today(17, 45), status: "SCHEDULED", ratings: { home: 1590, away: 1620 } },
  { id: "85366", league: "Portuguese Primeira Liga", leagueShort: "Primeira Liga", home: "Alverca", away: "Gil Vicente", homeShort: "ALV", awayShort: "GIL", kickoff: today(18, 0), status: "SCHEDULED", ratings: { home: 1560, away: 1590 } },
  { id: "74813", league: "Italian Serie A", leagueShort: "Italian Serie A", home: "AS Roma", away: "Juventus", homeShort: "ROM", awayShort: "JUV", kickoff: today(19, 45), status: "SCHEDULED", bestOdds: true, ratings: { home: 1760, away: 1790 } },
  { id: "82762", league: "Spanish LALIGA", leagueShort: "Spanish LALIGA", home: "Barcelona", away: "Real Sociedad", homeShort: "BAR", awayShort: "RSO", kickoff: today(20, 0), status: "SCHEDULED", bestOdds: true, ratings: { home: 1870, away: 1680 } },
];

const sampleLive: Match[] = [
  { id: "l1", league: "Italian Serie A", leagueShort: "Italian Serie A", home: "AC Milan", away: "Como", homeShort: "MIL", awayShort: "COM", kickoff: today(15, 0), status: "LIVE", minute: 66, score: { home: 1, away: 1 }, ratings: { home: 1780, away: 1590 } },
  { id: "l2", league: "Belgian Pro League", leagueShort: "Belgian Pro League", home: "Cercle Brugge KSV", away: "Zulte-Waregem", homeShort: "CBK", awayShort: "ZUL", kickoff: today(15, 15), status: "LIVE", minute: 55, score: { home: 2, away: 2 }, ratings: { home: 1620, away: 1580 } },
  { id: "l3", league: "English Premier League", leagueShort: "Premier League", home: "Liverpool", away: "Tottenham Hotspur", homeShort: "LIV", awayShort: "TOT", kickoff: today(15, 30), status: "HT", score: { home: 1, away: 0 }, hot: true, ratings: { home: 1840, away: 1700 } },
  { id: "l4", league: "Spanish LALIGA", leagueShort: "Spanish LALIGA", home: "Osasuna", away: "Villarreal", homeShort: "OSA", awayShort: "VIL", kickoff: today(15, 30), status: "HT", score: { home: 1, away: 3 }, ratings: { home: 1620, away: 1730 } },
  { id: "l5", league: "German Bundesliga", leagueShort: "German Bundesliga", home: "RB Leipzig", away: "Borussia Dortmund", homeShort: "RBL", awayShort: "DOR", kickoff: today(15, 30), status: "HT", score: { home: 1, away: 0 }, ratings: { home: 1770, away: 1775 } },
  { id: "l6", league: "Dutch Eredivisie", leagueShort: "Dutch Eredivisie", home: "Fortuna Sittard", away: "Sparta Rotterdam", homeShort: "FOR", awayShort: "SPA", kickoff: today(15, 45), status: "LIVE", minute: 42, score: { home: 1, away: 0 }, ratings: { home: 1590, away: 1620 } },
];

/** In-play betting stays off unless you have a real-time feed; free feeds are delayed and would be exploitable. */
const inPlayAllowed = () => process.env.FEED_INPLAY === "true";

async function all(): Promise<Match[]> {
  if (process.env.FIXTURES_SAMPLE === "true") return [...sampleLive, ...sampleUpcoming];
  const { feedMatches } = await import("@/server/feed");
  const { matches } = await feedMatches();
  const now = Date.now();
  return matches.map((m) => ({ ...m, minute: m.status === "LIVE" ? approxMinute(m.kickoff) : m.minute, closed: !(m.status === "SCHEDULED" && new Date(m.kickoff).getTime() > now) && !inPlayAllowed() }));
}

const sportOf = (m: Match) => m.sport ?? "football";

export async function getUpcomingMatches(sport: "football" | "basketball" | "volleyball" | "all" = "football"): Promise<Match[]> {
  const now = Date.now();
  return (await all()).filter((m) => sport === "all" || sportOf(m) === sport).filter((m) => m.status === "SCHEDULED" && new Date(m.kickoff).getTime() > now - 0).map((m, i) => ({ ...m, hot: i < 2 || m.hot, bestOdds: i < 8 }));
}

export async function getLiveMatches(): Promise<Match[]> {
  const now = Date.now();
  return (await all())
    .filter((m) => sportOf(m) === "football")
    .filter((m) => m.status === "LIVE" || m.status === "HT" || (m.status === "SCHEDULED" && new Date(m.kickoff).getTime() <= now && now - new Date(m.kickoff).getTime() < 3 * 3600_000))
    .map((m) => (m.status === "SCHEDULED" ? { ...m, status: "LIVE" as const, score: m.score ?? { home: 0, away: 0 } } : m))
    .map((m) => (m.status === "LIVE" ? { ...m, minute: approxMinute(m.kickoff) } : m));
}

/** The free feeds give no match clock, so the minute is an estimate from kickoff. */
function approxMinute(kickoff: string) {
  const e = Math.floor((Date.now() - new Date(kickoff).getTime()) / 60000);
  return Math.max(1, Math.min(90, e <= 47 ? e : e - 15));
}

export async function getMatchById(id: string): Promise<Match | undefined> {
  return (await all()).find((m) => m.id === id);
}

export async function getMatchesByIds(ids: string[]): Promise<Record<string, Match>> {
  const list = await all();
  return Object.fromEntries(ids.map((i) => [i, list.find((m) => m.id === i)]).filter(([, m]) => m) as [string, Match][]);
}
