import { MARGIN, type VGame } from "./catalog";
import { seeded, shuffle } from "./rng";

/* ------------------------------------------------------------------ model */

type Opt = { key: string; label: string; odds: number };
type Mkt = { id: string; name: string; options: Opt[] };
export type VEvent = { idx: number; kind: "football" | "basketball" | "dogs"; title: string; home?: string; away?: string; markets: Mkt[] };
export type EventResult = {
  idx: number; summary: string; winners: Record<string, string>;
  /** football: goal minutes as a fraction (0-1) of the round, side 0 = home; basketball: final points; dogs: finishing order (dog numbers) */
  goals?: { t: number; s: 0 | 1 }[]; pts?: [number, number]; order?: number[];
  /** basketball: running score at every minute of the 48, so the lead can change hands before the final result */
  path?: { h: number[]; a: number[] };
  /** dogs: the winner is not the leader mid-race */
  twist?: boolean;
};

const EPOCH = Date.UTC(2026, 0, 1);
/** Price from a true probability. Floor-rounded so the margin can only ever be kept, never given away. */
const price = (p: number) => Math.min(100, Math.max(1.01, Math.floor(((1 - MARGIN) / p) * 100) / 100));

/* ---------------------------------------------------------------- timing */

/**
 * Rounds overlap, as on BetNexa: betting for round N stays open for a whole cycle while round N-1 is played out
 * ("Live") and round N-2 shows as finished ("Results"). A round's result is revealed only after betting on it closed.
 */
export const cycleMs = (g: VGame) => g.bettingMs! + g.liveMs!;

export function roundInfo(g: VGame, now = Date.now()) {
  const C = cycleMs(g);
  const round = Math.floor((now - EPOCH) / C) + 1;
  const start = EPOCH + (round - 1) * C;
  return { round, start, closesAt: start + C, endsAt: start + C, phase: "betting" as const };
}

/** When a bet on this round can be settled: the round is played during the next cycle. */
export const endsAtOf = (g: VGame, round: number) => EPOCH + (round + 1) * cycleMs(g);

/* ------------------------------------------------------------------ teams */

const WORLD: [string, number][] = [["Brazil", 90], ["France", 89], ["Argentina", 90], ["England", 86], ["Spain", 88], ["Germany", 85], ["Portugal", 85], ["Netherlands", 83], ["Italy", 82], ["Belgium", 80], ["Croatia", 79], ["Uruguay", 78], ["Morocco", 78], ["Senegal", 75], ["Japan", 75], ["Mexico", 74], ["USA", 74], ["Nigeria", 72], ["Ghana", 70], ["Egypt", 70], ["Poland", 70], ["Sweden", 69], ["Turkey", 69], ["Cameroon", 67]];
const AFRICA: [string, number][] = [["Morocco", 82], ["Senegal", 80], ["Nigeria", 77], ["Egypt", 76], ["Algeria", 75], ["Ivory Coast", 75], ["Ghana", 74], ["Cameroon", 72], ["Tunisia", 72], ["Mali", 70], ["South Africa", 68], ["DR Congo", 67], ["Burkina Faso", 66], ["Cape Verde", 64], ["Guinea", 63], ["Zambia", 62]];
const CLUBS: [string, number][] = [["Lakeside FC", 80], ["Northgate United", 78], ["Harbour City", 77], ["Red Valley", 76], ["Stonebridge", 75], ["Eastwood Rovers", 74], ["Kingsway", 73], ["Riverside Athletic", 72], ["Crown Town", 71], ["Westfield", 70], ["Oakhill", 69], ["Silverlake", 68], ["Ironworks FC", 67], ["Greenfield", 66], ["Bayview", 65], ["Highland Park", 64], ["Southport", 63], ["Millbrook", 62], ["Fairhaven", 61], ["Redcliffe", 60]];
const HOOPS: [string, number][] = [["Accra Hawks", 82], ["Lagos Lions", 80], ["Kumasi Kings", 78], ["Abuja Eagles", 77], ["Tema Titans", 75], ["Ibadan Bulls", 74], ["Takoradi Tides", 72], ["Port Harcourt Sharks", 71], ["Cape Coast Cobras", 69], ["Enugu Rockets", 68], ["Tamale Thunder", 66], ["Kano Knights", 65]];
const DOGS = ["Blaze", "Rocket", "Shadow", "Lucky", "Bolt", "Ziggy", "Duke", "Scout", "Maple", "Tank", "Pepper", "Comet"];

const poolOf = (g: VGame) => (g.pool === "africa" ? AFRICA : g.pool === "clubs" ? CLUBS : WORLD);

/* ----------------------------------------------------------------- maths */

function pois(l: number, n = 12) {
  const out = [Math.exp(-l)];
  for (let k = 1; k <= n; k++) out.push((out[k - 1] * l) / k);
  return out;
}
const lam = (rh: number, ra: number) => {
  const d = (rh - ra) / 100;
  return { lh: 1.35 * Math.exp(0.75 * d), la: 1.35 * Math.exp(-0.75 * d) };
};

/**
 * Every match also gets a random "tempo" (cagey, normal or open) that nobody can see in advance. The prices below
 * average over all three tempos, so they stay exactly equal to the true chances: chaos without a hidden edge.
 */
const TEMPO: [number, number][] = [[0.55, 0.3], [1.0, 0.4], [1.6, 0.3]];

function footballProbs(rh: number, ra: number) {
  const { lh, la } = lam(rh, ra);
  let home = 0, draw = 0, away = 0, over = 0, btts = 0;
  for (const [tm, w] of TEMPO) {
    const ph = pois(lh * tm), pa = pois(la * tm);
    let tot = 0, h = 0, d = 0, a = 0, o = 0, b = 0;
    for (let i = 0; i < ph.length; i++)
      for (let j = 0; j < pa.length; j++) {
        const p = ph[i] * pa[j];
        tot += p;
        if (i > j) h += p; else if (i === j) d += p; else a += p;
        if (i + j > 2) o += p;
        if (i > 0 && j > 0) b += p;
      }
    home += (w * h) / tot; draw += (w * d) / tot; away += (w * a) / tot; over += (w * o) / tot; btts += (w * b) / tot;
  }
  return { home, draw, away, over, btts, lh, la };
}

const sample = (p: number[], r: () => number) => {
  let u = r(), s = 0;
  for (let k = 0; k < p.length; k++) { s += p[k]; if (u < s) return k; }
  return p.length - 1;
};

/** Home win chance, averaged over three kinds of game (tight, normal, wild) so upsets are common and still priced in. */
const basketProb = (rh: number, ra: number) => [7, 11, 18].reduce((s, k) => s + 1 / (1 + Math.exp(-((rh - ra + 3) / k))), 0) / 3;

/* -------------------------------------------------------- build the round */

type Fix = { kind: "football" | "basketball" | "dogs"; home?: string; away?: string; rh?: number; ra?: number; dogs?: { name: string; w: number }[] };

/** Who plays in this round. Uses its own random stream so it reveals nothing about the results. */
function fixtures(g: VGame, round: number): Fix[] {
  const r = seeded(`${g.slug}:${round}:fixtures`);
  const out: Fix[] = [];
  const footballs = (n: number, pool: [string, number][]) => {
    const t = shuffle(pool, r);
    for (let i = 0; i < n; i++) out.push({ kind: "football", home: t[2 * i][0], away: t[2 * i + 1][0], rh: t[2 * i][1] + (r() - 0.5) * 24, ra: t[2 * i + 1][1] + (r() - 0.5) * 24 });
  };
  const hoops = (n: number) => {
    const t = shuffle(HOOPS, r);
    for (let i = 0; i < n; i++) out.push({ kind: "basketball", home: t[2 * i][0], away: t[2 * i + 1][0], rh: t[2 * i][1] + (r() - 0.5) * 24, ra: t[2 * i + 1][1] + (r() - 0.5) * 24 });
  };
  const dogs = () => {
    const names = shuffle(DOGS, r).slice(0, 6);
    out.push({ kind: "dogs", dogs: names.map((name) => ({ name, w: Math.exp((r() - 0.5) * 2.2) })) });
  };
  if (g.kind === "football") footballs(g.events!, poolOf(g));
  else if (g.kind === "basketball") hoops(g.events!);
  else if (g.kind === "dogs") dogs();
  else if (g.kind === "mix") { footballs(1, WORLD); hoops(1); dogs(); }
  return out;
}

function dogProbs(dogs: { w: number }[]) {
  const tot = dogs.reduce((s, d) => s + d.w, 0);
  const p = dogs.map((d) => d.w / tot);
  const top3 = p.map(() => 0);
  const n = p.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      for (let k = 0; k < n; k++) {
        if (k === i || k === j) continue;
        const q = p[i] * (p[j] / (1 - p[i])) * (p[k] / (1 - p[i] - p[j]));
        top3[i] += q; top3[j] += q; top3[k] += q;
      }
    }
  // every ordered triple (first, second, third) was counted once and credited to all three dogs in it
  return { p, top3 };
}

export function buildRound(g: VGame, round: number): VEvent[] {
  return fixtures(g, round).map((f, idx): VEvent => {
    if (f.kind === "football") {
      const pr = footballProbs(f.rh!, f.ra!);
      return {
        idx, kind: "football", home: f.home, away: f.away, title: `${f.home} vs ${f.away}`,
        markets: [
          { id: "1X2", name: "Match result", options: [{ key: "1", label: "1", odds: price(pr.home) }, { key: "X", label: "X", odds: price(pr.draw) }, { key: "2", label: "2", odds: price(pr.away) }] },
          { id: "O/U 2.5", name: "Total goals 2.5", options: [{ key: "O", label: "Over", odds: price(pr.over) }, { key: "U", label: "Under", odds: price(1 - pr.over) }] },
          { id: "BTTS", name: "Both teams score", options: [{ key: "Y", label: "Yes", odds: price(pr.btts) }, { key: "N", label: "No", odds: price(1 - pr.btts) }] },
        ],
      };
    }
    if (f.kind === "basketball") {
      const p = basketProb(f.rh!, f.ra!);
      return {
        idx, kind: "basketball", home: f.home, away: f.away, title: `${f.home} vs ${f.away}`,
        markets: [{ id: "Winner", name: "Winner (incl. overtime)", options: [{ key: "1", label: "1", odds: price(p) }, { key: "2", label: "2", odds: price(1 - p) }] }],
      };
    }
    const { p, top3 } = dogProbs(f.dogs!);
    return {
      idx, kind: "dogs", title: "Dog race",
      markets: [
        { id: "Win", name: "Win", options: f.dogs!.map((d, i) => ({ key: String(i + 1), label: `${i + 1}. ${d.name}`, odds: price(p[i]) })) },
        { id: "Top 3", name: "Top 3 finish", options: f.dogs!.map((d, i) => ({ key: String(i + 1), label: `${i + 1}. ${d.name}`, odds: price(top3[i]) })) },
      ],
    };
  });
}

/* ------------------------------------------------------- decide the round */

/** The outcome of every event in a round. Only call this once betting on the round is closed. */
export function resolveRound(g: VGame, round: number): EventResult[] {
  const r = seeded(`${g.slug}:${round}:result`);
  return fixtures(g, round).map((f, idx): EventResult => {
    if (f.kind === "football") {
      const { lh, la } = lam(f.rh!, f.ra!);
      let u = r(), tm = TEMPO[TEMPO.length - 1][0];
      for (const [t, w] of TEMPO) { if (u < w) { tm = t; break; } u -= w; }
      const h = sample(pois(lh * tm), r), a = sample(pois(la * tm), r);
      // Each match is scripted at random: "steady" (the eventual winner is never behind) or "twist" (the loser leads
      // first and the winner turns it round). The final score is already fixed, only the order of the goals changes.
      const twist = r() < 0.5;
      const skew = 0.6 + r() * 0.9;
      const ts = Array.from({ length: h + a }, () => 0.04 + Math.pow(r(), skew) * 0.92).sort((x, y) => x - y);
      const win: 0 | 1 = h >= a ? 0 : 1, lose: 0 | 1 = win === 0 ? 1 : 0;
      let w = Math.max(h, a), l = Math.min(h, a), sw = 0, sl = 0;
      const sides: (0 | 1)[] = [];
      while (w + l > 0) {
        let pickW: boolean;
        if (h === a) pickW = r() < w / (w + l);
        else if (l === 0) pickW = true;
        else if (w === 0) pickW = false;
        else if (twist) pickW = sides.length === 0 ? false : r() < w / (w + l);
        else pickW = sw > sl ? r() < w / (w + l) : true;
        if (pickW) { sides.push(win); w--; sw++; } else { sides.push(lose); l--; sl++; }
      }
      const goals = ts.map((t, i) => ({ t, s: sides[i] }));
      return { idx, goals, summary: `${h} - ${a}`, winners: { "1X2": h > a ? "1" : h === a ? "X" : "2", "O/U 2.5": h + a > 2 ? "O" : "U", BTTS: h > 0 && a > 0 ? "Y" : "N" } };
    }
    if (f.kind === "basketball") {
      const homeWins = r() < basketProb(f.rh!, f.ra!);
      const total = 180 + Math.floor(r() * 40);
      const margin = 1 + Math.floor(-Math.log(1 - r()) * 9);
      const win = Math.ceil((total + margin) / 2), lose = total - win;
      const pts: [number, number] = homeWins ? [win, lose] : [lose, win];
      // a random-walk bridge for each team: it starts at 0, ends exactly at the final score and wanders in between
      const K = 48;
      const bridge = (final: number) => {
        const walk = [0];
        let wv = 0;
        for (let i = 1; i <= K; i++) { wv += (r() - 0.5) * 2; walk.push(wv); }
        const out = [0];
        for (let i = 1; i <= K; i++) out.push(Math.max(out[i - 1], Math.round(final * (i / K) + (walk[i] - (i / K) * walk[K]) * (final * 0.03))));
        out[K] = final;
        for (let i = K - 1; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1]);
        return out;
      };
      const pw = bridge(Math.max(pts[0], pts[1])), pl = bridge(Math.min(pts[0], pts[1]));
      const twistB = r() < 0.5;
      const lo = Math.min(pts[0], pts[1]);
      if (twistB) {
        // the loser takes the lead through the middle of the game, then the winner turns it round
        const from = 8 + Math.floor(r() * 8), to = from + 10 + Math.floor(r() * 10);
        for (let i = from; i <= to && i < K - 4; i++) pl[i] = Math.min(lo, Math.max(pl[i], pw[i] + 3));
        for (let i = 1; i <= K; i++) pl[i] = Math.max(pl[i], pl[i - 1]);
        for (let i = K - 1; i >= 0; i--) pl[i] = Math.min(pl[i], pl[i + 1]);
      } else {
        // the winner is never behind
        for (let i = 0; i <= K; i++) pw[i] = Math.max(pw[i], pl[i]);
        for (let i = 1; i <= K; i++) pw[i] = Math.max(pw[i], pw[i - 1]);
      }
      const homeIsWinner = pts[0] >= pts[1];
      const path = homeIsWinner ? { h: pw, a: pl } : { h: pl, a: pw };
      return { idx, pts, path, summary: homeWins ? `${win} - ${lose}` : `${lose} - ${win}`, winners: { Winner: homeWins ? "1" : "2" } };
    }
    // dogs: sequential draw weighted by strength, so the finishing order matches the prices
    const left = f.dogs!.map((d, i) => ({ i, w: d.w }));
    const order: number[] = [];
    while (left.length) {
      const tot = left.reduce((s, d) => s + d.w, 0);
      let u = r() * tot, k = 0;
      for (; k < left.length - 1; k++) { u -= left[k].w; if (u < 0) break; }
      order.push(left[k].i);
      left.splice(k, 1);
    }
    const names = order.map((i) => f.dogs![i].name);
    return { idx, twist: r() < 0.5, order: order.map((i) => i + 1), summary: `1st ${order[0] + 1}. ${names[0]} · 2nd ${order[1] + 1}. ${names[1]} · 3rd ${order[2] + 1}. ${names[2]}`, winners: { Win: String(order[0] + 1), "Top 3": order.slice(0, 3).map((i) => i + 1).join(",") } };
  });
}

export const wins = (market: string, key: string, winner: string) => (market === "Top 3" ? winner.split(",").includes(key) : winner === key);

