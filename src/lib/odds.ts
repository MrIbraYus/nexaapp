import type { Market, MarketDef, Match, OddsCell } from "./types";

/**
 * Model odds. These are NOT bookmaker odds: they come from a Poisson goals model driven by team ratings
 * (later: a dedicated prediction engine) with a fixed margin. In-play odds condition on the current score and
 * the minute. The app labels them as model odds. The server recomputes every price when a bet is placed.
 */
const MARGIN = 1.06;
const MAXG = 10;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const price = (p: number) => Math.max(1.01, Math.round((1 / (clamp(p, 0.005, 0.985) * MARGIN)) * 100) / 100);

export const formatOdds = (n: number) => n.toFixed(2);

type Pt = { h: number; a: number; p: number };

function pois(l: number): number[] {
  const out = [Math.exp(-l)];
  for (let k = 1; k <= MAXG; k++) out.push((out[k - 1] * l) / k);
  return out;
}

function lambdas(m: Match) {
  const d = (m.ratings.home - m.ratings.away + 60) / 400;
  const share = 1 / (1 + Math.pow(10, -d * 0.6));
  const g = clamp(2.2 + (m.ratings.home + m.ratings.away - 3000) / 900, 1.9, 3.4);
  return { lh: g * share, la: g * (1 - share) };
}

function grid(lh: number, la: number, offH: number, offA: number): Pt[] {
  const ph = pois(lh);
  const pa = pois(la);
  const out: Pt[] = [];
  for (let i = 0; i <= MAXG; i++) for (let j = 0; j <= MAXG; j++) out.push({ h: offH + i, a: offA + j, p: ph[i] * pa[j] });
  return out;
}

const live = (m: Match) => m.status === "LIVE" || m.status === "HT";
const minuteOf = (m: Match) => (m.status === "HT" ? 45 : clamp(m.minute ?? 0, 0, 90));

/** Distribution of the final score, and of the first-half score (null when first-half markets are closed). */
function dists(m: Match): { ft: Pt[]; h1: Pt[] | null } {
  const { lh, la } = lambdas(m);
  const sh = m.score?.home ?? 0;
  const sa = m.score?.away ?? 0;
  if (!live(m)) return { ft: grid(lh, la, 0, 0), h1: grid(lh * 0.45, la * 0.45, 0, 0) };
  const t = minuteOf(m);
  const rest = (90 - t) / 90;
  const ft = grid(lh * rest, la * rest, sh, sa);
  const h1 = t < 45 ? grid(lh * 0.45 * ((45 - t) / 45), la * 0.45 * ((45 - t) / 45), sh, sa) : null;
  return { ft, h1 };
}

const sum = (pts: Pt[], f: (h: number, a: number) => boolean) => pts.reduce((s, x) => (f(x.h, x.a) ? s + x.p : s), 0);

const SCORES: [number, number][] = [[1, 0], [2, 0], [3, 0], [2, 1], [3, 1], [0, 0], [1, 1], [2, 2], [0, 1], [0, 2], [1, 2], [1, 3]];

/** Every market we offer for a match right now. Empty when betting is closed. */
/* ---------------------------------------------------------------- basketball */

// Normal-distribution model: final margin ~ N(mu, 12) and combined points ~ N(total, 17). Overtime is included, so there is no draw.
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
const SD_MARGIN = 12, SD_TOTAL = 17;
const bkMu = (m: Match) => (m.ratings.home - m.ratings.away) * 0.03 + 2.5;
const bkTotal = (m: Match) => m.total && m.total > 120 && m.total < 280 ? m.total : 215;
const lineSign = (n: number) => (n > 0 ? `-${n}` : `+${-n}`);

function basketballCatalog(m: Match): MarketDef[] {
  if (m.status !== "SCHEDULED") return []; // no real-time model: in-play basketball stays closed
  const mu = bkMu(m), tot = bkTotal(m);
  const out: MarketDef[] = [];
  const pH = Phi(mu / SD_MARGIN);
  out.push({ id: "Winner", title: "Winner (incl. overtime)", group: "Main", layout: "row", cells: [
    { key: "1", label: "1", long: "Home", odds: price(pH) }, { key: "2", label: "2", long: "Away", odds: price(1 - pH) },
  ] });
  const l0 = Math.floor(mu) + 0.5;
  for (const L of [l0, l0 - 4, l0 + 4]) {
    const p = Phi((mu - L) / SD_MARGIN);
    out.push({ id: `SP${L}`, title: `Handicap (Home ${lineSign(L)})`, group: "Main", layout: "row", cells: [
      { key: "H", label: `Home ${lineSign(L)}`, long: `Home ${lineSign(L)}`, odds: price(p) },
      { key: "A", label: `Away ${lineSign(-L)}`, long: `Away ${lineSign(-L)}`, odds: price(1 - p) },
    ] });
  }
  const base = Math.floor(tot) + 0.5;
  const cells: OddsCell[] = [];
  for (const d of [-10, -5, 0, 5, 10]) {
    const line = base + d, o = 1 - Phi((line - tot) / SD_TOTAL);
    cells.push({ key: `O${line}`, label: `Over ${line}`, long: "Over", odds: price(o), line } as OddsCell, { key: `U${line}`, label: `Under ${line}`, long: "Under", odds: price(1 - o), line } as OddsCell);
  }
  out.push({ id: "O/U", title: "Total points", group: "Points", layout: "ou", cells });
  return out;
}

/** Volleyball (best of five sets): the chance of winning a set is solved from the match-win chance, then 3-0, 3-1 and 3-2 follow. */
function volleyballCatalog(m: Match): MarketDef[] {
  if (m.status !== "SCHEDULED") return [];
  const pm = 1 / (1 + Math.pow(10, -(m.ratings.home - m.ratings.away + 30) / 400));
  const win = (q: number) => q ** 3 * (1 + 3 * (1 - q) + 6 * (1 - q) ** 2);
  let lo = 0.01, hi = 0.99;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (win(mid) < pm) lo = mid; else hi = mid; }
  const q = (lo + hi) / 2, n = 1 - q;
  const h30 = q ** 3, h31 = 3 * q ** 3 * n, h32 = 6 * q ** 3 * n * n, a30 = n ** 3, a31 = 3 * n ** 3 * q;
  const homeWin = h30 + h31 + h32;
  const out: MarketDef[] = [{ id: "Winner", title: "Match winner", group: "Main", layout: "row", cells: [
    { key: "1", label: "1", long: "Home", odds: price(homeWin) }, { key: "2", label: "2", long: "Away", odds: price(1 - homeWin) },
  ] }];
  // set handicap: home -1.5 needs a 3-0 or 3-1 win; home +1.5 loses only to a 3-0 or 3-1 defeat
  for (const [L, p] of [[1.5, h30 + h31], [-1.5, 1 - a30 - a31]] as const)
    out.push({ id: `SP${L}`, title: `Set handicap (Home ${lineSign(L)})`, group: "Main", layout: "row", cells: [
      { key: "H", label: `Home ${lineSign(L)}`, long: `Home ${lineSign(L)}`, odds: price(p) }, { key: "A", label: `Away ${lineSign(-L)}`, long: `Away ${lineSign(-L)}`, odds: price(1 - p) },
    ] });
  const over = 1 - h30 - a30; // four or five sets
  out.push({ id: "O/U", title: "Total sets", group: "Points", layout: "ou", cells: [
    { key: "O3.5", label: "Over 3.5", long: "Over", odds: price(over), line: 3.5 } as OddsCell, { key: "U3.5", label: "Under 3.5", long: "Under", odds: price(1 - over), line: 3.5 } as OddsCell,
  ] });
  return out;
}

export function catalog(m: Match): MarketDef[] {
  if (m.status === "FT" || m.closed) return [];
  if (m.sport === "basketball") return basketballCatalog(m);
  if (m.sport === "volleyball") return volleyballCatalog(m);
  const { ft, h1 } = dists(m);
  const out: MarketDef[] = [];
  const add = (def: Omit<MarketDef, "cells">, cells: { key: string; label: string; long: string; p: number }[]) => {
    if (cells.some((c) => c.p > 0.97)) return; // effectively decided: suspended
    out.push({ ...def, cells: cells.map((c) => ({ key: c.key, label: c.label, long: c.long, odds: price(c.p) })) });
  };

  const home = sum(ft, (h, a) => h > a), draw = sum(ft, (h, a) => h === a), away = sum(ft, (h, a) => h < a);
  add({ id: "1X2", title: "Match Result", group: "Main", layout: "row" }, [
    { key: "1", label: "1", long: "Home", p: home }, { key: "X", label: "X", long: "Draw", p: draw }, { key: "2", label: "2", long: "Away", p: away },
  ]);

  // Over/Under grid. Only lines that are still open are offered.
  const cur = (m.score?.home ?? 0) + (m.score?.away ?? 0);
  const ouCells: { key: string; label: string; long: string; p: number; line: number }[] = [];
  for (const line of [1.5, 2.5, 3.5, 4.5, 5.5]) {
    if (live(m) && cur > line) continue;
    const o = sum(ft, (h, a) => h + a > line);
    ouCells.push({ key: `O${line}`, label: `Over ${line}`, long: "Over", p: o, line }, { key: `U${line}`, label: `Under ${line}`, long: "Under", p: 1 - o, line });
  }
  const ouOk = ouCells.filter((_c, i, arr) => !(arr[i - (i % 2)].p > 0.97 || arr[i - (i % 2) + 1].p > 0.97));
  if (ouOk.length) out.push({ id: "O/U", title: "Over/Under", group: "Goals", layout: "ou", cells: ouOk.map((c) => ({ key: c.key, label: c.label, long: c.long, odds: price(c.p), line: c.line })) as OddsCell[] });

  add({ id: "DC", title: "Double Chance", group: "Main", layout: "row" }, [
    { key: "1X", label: "1X", long: "Home or Draw", p: home + draw }, { key: "12", label: "12", long: "Home or Away", p: home + away }, { key: "X2", label: "X2", long: "Draw or Away", p: draw + away },
  ]);
  add({ id: "BTTS", title: "Both Teams to Score", group: "Goals", layout: "row" }, [
    { key: "Y", label: "Yes", long: "Yes", p: sum(ft, (h, a) => h > 0 && a > 0) }, { key: "N", label: "No", long: "No", p: sum(ft, (h, a) => h === 0 || a === 0) },
  ]);
  const dnb = home + away || 1;
  add({ id: "DNB", title: "Draw No Bet", group: "Main", layout: "row" }, [
    { key: "1", label: "Home", long: "Home", p: home / dnb }, { key: "2", label: "Away", long: "Away", p: away / dnb },
  ]);
  if (h1) {
    add({ id: "1H1X2", title: "1st Half 1X2", group: "Half", layout: "row" }, [
      { key: "1", label: "1", long: "Home", p: sum(h1, (h, a) => h > a) }, { key: "X", label: "X", long: "Draw", p: sum(h1, (h, a) => h === a) }, { key: "2", label: "2", long: "Away", p: sum(h1, (h, a) => h < a) },
    ]);
    const hc = h1.length ? (m.score ? m.score.home + m.score.away : 0) : 0;
    if (!(live(m) && hc > 1.5)) {
      const o = sum(h1, (h, a) => h + a > 1.5);
      add({ id: "1st Half O/U", title: "1st Half Over/Under 1.5", group: "Half", layout: "row" }, [
        { key: "H1O1.5", label: "Over 1.5", long: "Over 1.5", p: o }, { key: "H1U1.5", label: "Under 1.5", long: "Under 1.5", p: 1 - o },
      ]);
    }
  }
  add({ id: "OE", title: "Total Goals Odd/Even", group: "Goals", layout: "row" }, [
    { key: "ODD", label: "Odd", long: "Odd", p: sum(ft, (h, a) => (h + a) % 2 === 1) }, { key: "EVEN", label: "Even", long: "Even", p: sum(ft, (h, a) => (h + a) % 2 === 0) },
  ]);
  add({ id: "Handicap", title: "Handicap (Home -1.5)", group: "Main", layout: "row" }, [
    { key: "AH-1.5", label: "Home -1.5", long: "Home -1.5", p: sum(ft, (h, a) => h - a >= 2) }, { key: "AH+1.5", label: "Away +1.5", long: "Away +1.5", p: sum(ft, (h, a) => h - a <= 1) },
  ]);
  if (!live(m) || (m.score?.home ?? 0) < 2) {
    const o = sum(ft, (h) => h > 1.5);
    add({ id: "Home O/U", title: "Home Over/Under 1.5", group: "Goals", layout: "row" }, [
      { key: "HO1.5", label: "Over 1.5", long: "Over 1.5", p: o }, { key: "HU1.5", label: "Under 1.5", long: "Under 1.5", p: 1 - o },
    ]);
  }
  if (!live(m) || (m.score?.away ?? 0) < 2) {
    const o = sum(ft, (_h, a) => a > 1.5);
    add({ id: "Away O/U", title: "Away Over/Under 1.5", group: "Goals", layout: "row" }, [
      { key: "AO1.5", label: "Over 1.5", long: "Over 1.5", p: o }, { key: "AU1.5", label: "Under 1.5", long: "Under 1.5", p: 1 - o },
    ]);
  }
  const cs = SCORES.filter(([h, a]) => h >= (m.score?.home ?? 0) && a >= (m.score?.away ?? 0) || !live(m)).map(([h, a]) => ({ key: `${h}:${a}`, label: `${h}:${a}`, long: `${h}:${a}`, p: sum(ft, (x, y) => x === h && y === a) }));
  if (cs.length) out.push({ id: "CS", title: "Correct Score", group: "Goals", layout: "cs", cells: cs.map((c) => ({ key: c.key, label: c.label, long: c.long, odds: price(c.p) })) });
  return out;
}

export function findCell(m: Match, market: string, key: string) {
  const def = catalog(m).find((d) => d.id === market);
  const cell = def?.cells.find((c) => c.key === key);
  return def && cell ? { def, cell } : null;
}

/** Text shown on the slip for a pick. */
export function pickLabel(m: Match, def: MarketDef, cell: OddsCell): string {
  if (def.id === "1X2" || def.id === "DNB" || def.id === "1H1X2") return cell.key === "1" ? m.home : cell.key === "2" ? m.away : "Draw";
  if (def.id === "O/U") return `${cell.long} ${(cell as OddsCell & { line?: number }).line}`;
  if (def.id === "Winner") return cell.key === "1" ? m.home : m.away;
  if (def.id.startsWith("SP")) return `${cell.key === "H" ? m.home : m.away} ${cell.long.split(" ")[1]}`;
  return cell.long;
}

/** Legacy helper used by the home page tiles and the live table. */
export function marketOdds(m: Match, market: Market): OddsCell[] {
  const def = catalog(m).find((d) => d.id === (market === "1st Half O/U" ? "1st Half O/U" : market));
  if (!def) return [];
  if (market === "O/U") return def.cells.filter((c) => c.key === "O2.5" || c.key === "U2.5");
  return def.cells;
}

/* ------------------------------------------------------------- settlement */

export type Outcome = "won" | "lost" | "void";
export type FinalResult = { home: number; away: number; htHome: number; htAway: number };

/** Decide a selection from the final result (and half-time result for first-half markets). */
export function settleSelection(market: string, key: string, r: FinalResult): Outcome {
  const { home: h, away: a } = r;
  const w = (c: boolean): Outcome => (c ? "won" : "lost");
  if (market === "Winner") return h === a ? "void" : w(key === "1" ? h > a : a > h);
  if (market.startsWith("SP")) { const L = Number(market.slice(2)); return h - a === L ? "void" : w(key === "H" ? h - a > L : h - a < L); }
  switch (market) {
    case "1X2": return w(key === "1" ? h > a : key === "X" ? h === a : h < a);
    case "1H1X2": return w(key === "1" ? r.htHome > r.htAway : key === "X" ? r.htHome === r.htAway : r.htHome < r.htAway);
    case "DC": return w(key === "1X" ? h >= a : key === "12" ? h !== a : h <= a);
    case "DNB": return h === a ? "void" : w(key === "1" ? h > a : h < a);
    case "BTTS": return w((h > 0 && a > 0) === (key === "Y"));
    case "OE": return w(((h + a) % 2 === 1) === (key === "ODD"));
    case "Handicap": return w(key === "AH-1.5" ? h - a >= 2 : h - a <= 1);
    case "CS": return w(key === `${h}:${a}`);
    case "O/U": { const line = Number(key.slice(1)); return w(key[0] === "O" ? h + a > line : h + a < line); }
    case "1st Half O/U": return w(key.startsWith("H1O") ? r.htHome + r.htAway > 1.5 : r.htHome + r.htAway < 1.5);
    case "Home O/U": return w(key.startsWith("HO") ? h > 1.5 : h < 1.5);
    case "Away O/U": return w(key.startsWith("AO") ? a > 1.5 : a < 1.5);
  }
  return "void";
}

/** Model estimates shown on the Stats tab. */
export function modelStats(m: Match) {
  if (m.sport === "volleyball") {
    const hw = catalog(m).find((d) => d.id === "Winner")?.cells ?? [];
    const pct = (c?: OddsCell) => (c ? Math.round(100 / (c.odds * MARGIN)) : 50);
    const o = catalog(m).find((d) => d.id === "O/U")?.cells[0];
    return { home: pct(hw[0]), draw: 0, away: pct(hw[1]), over25: pct(o), btts: 0, xgHome: 0, xgAway: 0 };
  }
  if (m.sport === "basketball") {
    const pH = Phi(bkMu(m) / SD_MARGIN), tot = bkTotal(m);
    return { home: Math.round(pH * 100), draw: 0, away: Math.round((1 - pH) * 100), over25: Math.round((1 - Phi((Math.floor(tot) + 0.5 - tot) / SD_TOTAL)) * 100), btts: 0, xgHome: Math.round((tot / 2 + bkMu(m) / 2) * 10) / 10, xgAway: Math.round((tot / 2 - bkMu(m) / 2) * 10) / 10 };
  }
  const { ft } = dists(m);
  const pct = (x: number) => Math.round(x * 100);
  const { lh, la } = lambdas(m);
  return {
    home: pct(sum(ft, (h, a) => h > a)),
    draw: pct(sum(ft, (h, a) => h === a)),
    away: pct(sum(ft, (h, a) => h < a)),
    over25: pct(sum(ft, (h, a) => h + a > 2.5)),
    btts: pct(sum(ft, (h, a) => h > 0 && a > 0)),
    xgHome: Math.round(lh * 100) / 100,
    xgAway: Math.round(la * 100) / 100,
  };
}
