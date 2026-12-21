import type { LeagueTable } from "@/lib/types";
import { loadSnapshot, saveSnapshot } from "./snapshot";
import { LEAGUES, espnTable, footballDataTable, openLigaTable } from "./providers";
import { supabaseConfigured, supabaseLeagues, supabaseTable } from "./supabase";

const g = globalThis as unknown as { __tables?: Map<string, { at: number; t: LeagueTable }>; __sbLeagues?: { at: number; list: { code: string; name: string }[] } };
const TTL = 30 * 60_000;

async function sbLeagues() {
  if (!supabaseConfigured()) return [];
  if (g.__sbLeagues && Date.now() - g.__sbLeagues.at < TTL) return g.__sbLeagues.list;
  try {
    const list = await supabaseLeagues();
    g.__sbLeagues = { at: Date.now(), list };
    void saveSnapshot("sb-leagues", list);
    return list;
  } catch {
    const old = g.__sbLeagues?.list ?? (await loadSnapshot<{ code: string; name: string }[]>("sb-leagues")) ?? [];
    g.__sbLeagues = { at: Date.now() - TTL + 2 * 60_000, list: old };
    return old;
  }
}

/** Leagues that can currently be served: the Supabase database first, then OpenLigaDB and football-data.org (token). */
export async function availableLeagues() {
  const fd = !!process.env.FOOTBALL_DATA_ORG_TOKEN;
  const sb = await sbLeagues();
  const names = new Set(sb.map((l) => l.name.toLowerCase()));
  const others = LEAGUES.filter((l) => (l.source === "espn" ? true : l.source === "ol" ? process.env.OPENLIGADB !== "false" && !(fd && l.code === "bl1") : fd))
    .map(({ code, name }) => ({ code, name }))
    .filter((l) => !names.has(l.name.toLowerCase()));
  // Major League Soccer comes first: it is the league the Teams / Standings pages open on
  return [...others.filter((l) => l.code.startsWith("espn-")), ...sb, ...others.filter((l) => !l.code.startsWith("espn-"))];
}

export async function getTable(code: string): Promise<LeagueTable | null> {
  const avail = await availableLeagues();
  const found = avail.find((l) => l.code === code);
  if (!found) return null;
  const lg = LEAGUES.find((l) => l.code === code);
  g.__tables ??= new Map();
  const hit = g.__tables.get(code);
  if (hit && Date.now() - hit.at < TTL) return hit.t;
  try {
    const t = code.startsWith("sb-")
      ? await supabaseTable(code, found.name)
      : lg!.source === "espn"
        ? await espnTable(code, lg!.name)
        : lg!.source === "ol"
          ? await openLigaTable(code, lg!.name)
        : await footballDataTable(process.env.FOOTBALL_DATA_ORG_TOKEN!, code.slice(3), lg!.name);
    g.__tables.set(code, { at: Date.now(), t });
    if (t.rows.length) void saveSnapshot(`table-${code}`, t);
    return t;
  } catch {
    // provider down: serve the last good table (memory first, then disk) and retry again in 2 minutes
    const old = hit?.t ?? (await loadSnapshot<LeagueTable>(`table-${code}`));
    if (old) g.__tables.set(code, { at: Date.now() - TTL + 2 * 60_000, t: old });
    return old;
  }
}
