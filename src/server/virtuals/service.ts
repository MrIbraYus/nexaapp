import { randomUUID } from "node:crypto";
import { getStore } from "../store";
import { post } from "../ledger/ledger";
import { PaymentError } from "../payments/types";
import type { Bet, BetSelection, DB, User } from "../store/types";
import { makeCode } from "../bets/service";
import { maxPayout, stakeLimits } from "../bets/config";
import { MARGIN, gameBySlug, isRound } from "./catalog";
import { buildRound, endsAtOf, resolveRound, roundInfo, wins } from "./rounds";
import { rand, randInt } from "./rng";

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Same responsible-betting checks the sportsbook uses. */
function checkStake(db: DB, user: User, stake: number, total: number) {
  const lim = stakeLimits[user.currency];
  if (stake < lim.min) throw new PaymentError("BELOW_MIN", `Minimum stake is ${(lim.min / 100).toLocaleString()}.`);
  if (stake > lim.max) throw new PaymentError("ABOVE_MAX", `Maximum stake is ${(lim.max / 100).toLocaleString()}.`);
  const c = user.controls;
  if (c?.breakUntil && new Date(c.breakUntil) > new Date()) throw new PaymentError("BETTING_BLOCKED", `You are on a break until ${new Date(c.breakUntil).toLocaleDateString("en-GB")}.`, 403);
  if (c?.maxStake && stake > c.maxStake * 100) throw new PaymentError("BETTING_BLOCKED", `Your maximum stake per bet is ${c.maxStake}.`, 403);
  if (c?.dailyLimit) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const today = db.ledger.filter((e) => e.userId === user.id && e.type === "BET_STAKE" && new Date(e.createdAt) >= start).reduce((s, e) => s - e.amount, 0);
    if (today + total > c.dailyLimit * 100) throw new PaymentError("BETTING_BLOCKED", `This would pass your daily stake limit of ${c.dailyLimit}.`, 403);
  }
}

const toMinor = (stake: unknown) => {
  const s = Math.round(Number(stake) * 100);
  if (!Number.isInteger(s) || s <= 0) throw new PaymentError("INVALID_AMOUNT", "Enter a valid stake.");
  return s;
};

function debit(db: DB, user: User, id: string, code: string, amount: number) {
  try {
    post(db, { key: `bet:${id}:stake`, userId: user.id, currency: user.currency, amount: -amount, type: "BET_STAKE", refType: "bet", refId: id, note: `Bet ${code}` });
  } catch {
    throw new PaymentError("INSUFFICIENT_FUNDS", "Your balance is too low for this bet.");
  }
}

/* ------------------------------------------------------------ round games */

export type RoundBetInput = { slug: string; round: number; type: "single" | "multiple"; stake: number; selections: { idx: number; market: string; key: string }[] };

export async function placeRoundBet(userId: string, input: RoundBetInput): Promise<Bet[]> {
  const g = gameBySlug(String(input.slug));
  if (!g || !isRound(g)) throw new PaymentError("NOT_FOUND", "Unknown game.", 404);
  if (input.type !== "single" && input.type !== "multiple") throw new PaymentError("INVALID_INPUT", "Choose Single or Multiple.");
  const info = roundInfo(g);
  if (Number(input.round) !== info.round || info.closesAt - Date.now() < 1500)
    throw new PaymentError("SUSPENDED", "Betting for this round is closed. Bet on the next round.", 409);
  if (!Array.isArray(input.selections) || !input.selections.length) throw new PaymentError("INVALID_INPUT", "Add a selection first.");
  if (input.selections.length > 20) throw new PaymentError("INVALID_INPUT", "A slip can have at most 20 selections.");

  const events = buildRound(g, info.round);
  const sels: BetSelection[] = input.selections.map((s) => {
    const ev = events[Number(s.idx)];
    const mkt = ev?.markets.find((m) => m.id === String(s.market));
    const opt = mkt?.options.find((o) => o.key === String(s.key));
    if (!ev || !mkt || !opt) throw new PaymentError("SUSPENDED", "A selection on your slip is no longer available.", 409);
    return { matchId: `v:${g.slug}:${info.round}:${ev.idx}`, matchLabel: ev.title, market: mkt.id, key: opt.key, pick: ev.kind === "dogs" ? opt.label : mkt.id === "1X2" ? (opt.key === "1" ? ev.home! : opt.key === "2" ? ev.away! : "Draw") : opt.label, odds: opt.odds, result: "pending" };
  });
  if (input.type === "multiple") {
    if (sels.length < 2) throw new PaymentError("INVALID_INPUT", "A multiple bet needs at least 2 selections.");
    if (new Set(sels.map((s) => s.matchId)).size !== sels.length) throw new PaymentError("INVALID_INPUT", "A multiple bet can have only one selection per event.");
  }
  const stake = toMinor(input.stake);

  return getStore().update((db) => {
    const user = db.users[userId];
    if (!user) throw new PaymentError("UNAUTHORIZED", "Please log in to continue.", 401);
    const groups = input.type === "multiple" ? [sels] : sels.map((s) => [s]);
    checkStake(db, user, stake, stake * groups.length);
    const bets: Bet[] = [];
    for (const grp of groups) {
      const totalOdds = r2(grp.reduce((p, s) => p * s.odds, 1));
      const id = randomUUID();
      const bet: Bet = {
        id, code: makeCode(db, 8), userId, type: input.type, stake, currency: user.currency,
        selections: grp.map((s) => ({ ...s })), totalOdds,
        potentialWin: Math.min(Math.floor(stake * totalOdds), maxPayout[user.currency]),
        status: "open", createdAt: new Date().toISOString(),
        virtual: { slug: g.slug, round: info.round, settleAt: new Date(endsAtOf(g, info.round)).toISOString() },
      };
      debit(db, user, id, bet.code, stake);
      db.bets[id] = bet;
      bets.push(bet);
    }
    return bets;
  });
}

/** Settle every finished virtual round bet. Safe to call any time: a bet settles once. */
export function settleDue(db: DB, userId?: string) {
  const now = Date.now();
  let settled = 0;
  const cache = new Map<string, ReturnType<typeof resolveRound>>();
  for (const bet of Object.values(db.bets)) {
    const v = bet.virtual;
    if (!v || bet.status !== "open" || !v.round || !v.settleAt || (userId && bet.userId !== userId)) continue;
    if (new Date(v.settleAt).getTime() > now) continue;
    const g = gameBySlug(v.slug);
    if (!g) continue;
    const k = `${v.slug}:${v.round}`;
    if (!cache.has(k)) cache.set(k, resolveRound(g, v.round));
    const res = cache.get(k)!;
    for (const s of bet.selections) {
      const idx = Number(s.matchId.split(":")[3]);
      const winner = res[idx]?.winners[s.market];
      s.result = winner !== undefined && wins(s.market, s.key, winner) ? "won" : "lost";
    }
    const lost = bet.selections.some((s) => s.result === "lost");
    bet.settledAt = new Date().toISOString();
    if (lost) {
      bet.status = "lost";
      bet.payout = 0;
    } else {
      bet.status = "won";
      bet.payout = Math.min(Math.floor(bet.stake * bet.totalOdds), maxPayout[bet.currency]);
      post(db, { key: `bet:${bet.id}:payout`, userId: bet.userId, currency: bet.currency, amount: bet.payout, type: "BET_PAYOUT", refType: "bet", refId: bet.id, note: `Bet ${bet.code} won` });
    }
    settled++;
  }
  return settled;
}

export const hasDue = (db: DB, userId: string) =>
  Object.values(db.bets).some((b) => b.userId === userId && b.status === "open" && b.virtual?.settleAt && new Date(b.virtual.settleAt).getTime() <= Date.now());

export async function settleDueFor(userId: string) {
  return getStore().update((db) => settleDue(db, userId));
}

/* ---------------------------------------------------------- instant games */

export type InstantInput = { slug: string; stake: number; picks?: unknown; pick?: unknown };
export type InstantResult = { bet: Bet; outcome: Record<string, unknown>; won: boolean; payout: number; balance: number };

const LUCKY_N = 20;
const luckyOdds = (k: number) => Math.floor(((1 - MARGIN) * LUCKY_N / k) * 100) / 100;

const SPIN_SLOTS = 8;
const isRed = (slot: number) => slot % 2 === 1;
export const spinOdds = { slot: Math.floor((1 - MARGIN) * SPIN_SLOTS * 100) / 100, colour: Math.floor((1 - MARGIN) * 2 * 100) / 100 };

/** Jackpot prize table: multiplier of the stake and its probability. Long-run return = sum(mult x p). */
export const JACKPOT: { mult: number; p: number }[] = [
  { mult: 1000, p: 0.00008 },
  { mult: 100, p: 0.0008 },
  { mult: 10, p: 0.01 },
  { mult: 3, p: 0.07 },
  { mult: 2, p: 0.02 },
  { mult: 1.5, p: 0.2 },
  { mult: 0.5, p: 0.2 },
  { mult: 0, p: 0.49912 },
];
export const jackpotRtp = JACKPOT.reduce((s, x) => s + x.mult * x.p, 0);

export async function playInstant(userId: string, input: InstantInput): Promise<InstantResult> {
  const g = gameBySlug(String(input.slug));
  if (!g || (g.kind !== "lucky" && g.kind !== "spin" && g.kind !== "jackpot")) throw new PaymentError("NOT_FOUND", "Unknown game.", 404);
  const stake = toMinor(input.stake);

  return getStore().update((db) => {
    const user = db.users[userId];
    if (!user) throw new PaymentError("UNAUTHORIZED", "Please log in to continue.", 401);
    checkStake(db, user, stake, stake);

    let odds = 0, label = "", market = "", key = "", won = false, mult = 0;
    const outcome: Record<string, unknown> = {};

    if (g.kind === "lucky") {
      const picks = [...new Set((Array.isArray(input.picks) ? input.picks : []).map(Number))].filter((n) => Number.isInteger(n) && n >= 1 && n <= LUCKY_N);
      if (picks.length < 1 || picks.length > 5) throw new PaymentError("INVALID_INPUT", "Pick between 1 and 5 numbers.");
      picks.sort((a, b) => a - b);
      const ball = randInt(1, LUCKY_N);
      odds = luckyOdds(picks.length);
      won = picks.includes(ball);
      mult = won ? odds : 0;
      label = `Ball ${ball}`; market = `Pick ${picks.length}`; key = picks.join(",");
      outcome.ball = ball; outcome.picks = picks;
    } else if (g.kind === "spin") {
      const pick = String(input.pick ?? "");
      const m = /^S([1-8])$/.exec(pick);
      if (!m && pick !== "RED" && pick !== "BLACK") throw new PaymentError("INVALID_INPUT", "Pick a slot or a colour.");
      const slot = randInt(1, SPIN_SLOTS);
      odds = m ? spinOdds.slot : spinOdds.colour;
      won = m ? Number(m[1]) === slot : pick === (isRed(slot) ? "RED" : "BLACK");
      mult = won ? odds : 0;
      label = `Slot ${slot} (${isRed(slot) ? "red" : "black"})`; market = m ? "Slot" : "Colour"; key = pick;
      outcome.slot = slot; outcome.pick = pick;
    } else {
      let u = rand(), tier = JACKPOT[JACKPOT.length - 1];
      for (const t of JACKPOT) { if (u < t.p) { tier = t; break; } u -= t.p; }
      mult = tier.mult; won = mult >= 1;
      odds = mult; label = mult ? `${mult}x` : "No prize"; market = "Spin"; key = "SPIN";
      outcome.mult = mult;
    }

    const id = randomUUID();
    const payout = Math.min(Math.floor(stake * mult), maxPayout[user.currency]);
    const bet: Bet = {
      id, code: makeCode(db, 8), userId, type: "single", stake, currency: user.currency,
      selections: [{ matchId: `v:${g.slug}:${id}`, matchLabel: `${g.title}: ${label}`, market, key, pick: g.kind === "jackpot" ? "Spin" : g.kind === "lucky" ? `Numbers ${key}` : key, odds: g.kind === "jackpot" ? 0 : odds, result: won ? "won" : "lost" }],
      totalOdds: g.kind === "jackpot" ? mult : odds, potentialWin: payout,
      status: payout > 0 ? "won" : "lost", payout, createdAt: new Date().toISOString(), settledAt: new Date().toISOString(),
      virtual: { slug: g.slug },
    };
    debit(db, user, id, bet.code, stake);
    if (payout > 0) post(db, { key: `bet:${id}:payout`, userId, currency: user.currency, amount: payout, type: "BET_PAYOUT", refType: "bet", refId: id, note: `Bet ${bet.code} ${payout >= stake ? "won" : "partial return"}` });
    db.bets[id] = bet;
    const balance = db.ledger.filter((e) => e.userId === userId && e.currency === user.currency).reduce((s, e) => s + e.amount, 0);
    return { bet, outcome, won: payout > stake || (g.kind !== "jackpot" && won), payout, balance };
  });
}
