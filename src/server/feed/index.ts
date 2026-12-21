import type { Match } from "@/lib/types";
import { footballData, openLiga } from "./providers";
import { supabaseConfigured, supabaseMatches } from "./supabase";
import { apiSportsMatches } from "./apisports";
import { loadSnapshot, saveSnapshot } from "./snapshot";

const g = globalThis as unknown as { __feed?: { at: number; matches: Match[]; sources: string[]; errors: string[]; inflight?: Promise<void> } };

const ttl = (matches: Match[]) => (matches.some((m) => m.status === "LIVE" || m.status === "HT") ? 60_000 : 10 * 60_000);

async function refresh() {
  const from = new Date(Date.now() - 2 * 86400_000);
  const to = new Date(Date.now() + 7 * 86400_000);
  const jobs: Promise<{ name: string; matches: Match[] }>[] = [];
  const token = process.env.FOOTBALL_DATA_ORG_TOKEN;
  // The football data stored in Supabase goes first: when two sources list the same fixture, the first one is kept.
  if (supabaseConfigured()) jobs.push(supabaseMatches(from, to).then((f) => ({ name: "supabase", matches: f.matches })));
  if (token) jobs.push(footballData(token, from, to).then((f) => ({ name: "football-data.org", matches: f.matches })));
  if (process.env.OPENLIGADB !== "false") jobs.push(openLiga(from, to).then((f) => ({ name: "openligadb", matches: f.matches })));
  const apiKey = process.env.APISPORTS_KEY;
  if (apiKey) for (const sp of ["basketball", "volleyball"] as const) jobs.push(apiSportsMatches(sp, apiKey).then((m) => ({ name: `api-sports ${sp}`, matches: m })));
  const done = await Promise.allSettled(jobs);
  const matches: Match[] = [];
  const sources: string[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  done.forEach((d) => {
    if (d.status !== "fulfilled") return void errors.push(String(d.reason?.message ?? d.reason));
    sources.push(d.value.name);
    for (const m of d.value.matches) {
      // the same fixture can come from two providers: keep the first one
      const k = `${m.home}|${m.away}|${m.kickoff.slice(0, 10)}`;
      if (!seen.has(k)) (seen.add(k), matches.push(m));
    }
  });
  // keep the last good data if everything failed (memory first, then the copy saved on disk)
  if (!sources.length && !g.__feed?.matches.length) {
    const snap = await loadSnapshot<Match[]>("matches");
    if (snap?.length) g.__feed = { at: 0, matches: snap, sources: ["saved copy"], errors };
  }
  if (!sources.length && g.__feed?.matches.length) {
    g.__feed.errors = errors;
    g.__feed.at = Date.now() - ttl(g.__feed.matches) + 30_000;
    return;
  }
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  g.__feed = { at: Date.now(), matches, sources, errors };
  if (matches.length) void saveSnapshot("matches", matches);
  await settleFinished(matches).catch((e) => console.error("[feed] settle failed", e));
}

/** Settle open bets on matches the feed reports as finished. Idempotent. */
async function settleFinished(matches: Match[]) {
  const { getStore } = await import("../store");
  const { settleMatch } = await import("../bets/service");
  const open = await getStore().read((db) => new Set(Object.values(db.bets).filter((b) => b.status === "open").flatMap((b) => b.selections.filter((s) => s.result === "pending").map((s) => s.matchId))));
  for (const m of matches) {
    if (m.status !== "FT" || !m.score || !open.has(m.id)) continue;
    // half-time markets need the half-time score; without it we leave the bet open rather than guess
    if (!m.ht) continue;
    await settleMatch(m.id, { home: m.score.home, away: m.score.away, htHome: m.ht.home, htAway: m.ht.away });
  }
}

export async function feedMatches(): Promise<{ matches: Match[]; sources: string[]; errors: string[] }> {
  const cur = g.__feed;
  if (cur && Date.now() - cur.at < ttl(cur.matches)) return cur;
  if (!cur?.inflight) {
    const p = refresh().finally(() => {
      if (g.__feed) g.__feed.inflight = undefined;
    });
    if (g.__feed) g.__feed.inflight = p;
    else g.__feed = { at: 0, matches: [], sources: [], errors: [], inflight: p };
  }
  await g.__feed!.inflight;
  return g.__feed!;
}
