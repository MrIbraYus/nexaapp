import { randomBytes, randomUUID } from "node:crypto";
import { getStore } from "../store";
import { post } from "../ledger/ledger";
import { PaymentError } from "../payments/types";
import type { Bet, BetSelection, DB } from "../store/types";
import { findCell, pickLabel, settleSelection, type FinalResult } from "@/lib/odds";
import { getMatchesByIds } from "@/lib/fixtures";
import { BOOKING_DAYS, MAX_SELECTIONS, maxPayout, stakeLimits } from "./config";

export type SelectionInput = { matchId: string; market: string; key: string; odds?: number };

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const makeCode = (db: DB, n: number) => {
  for (;;) {
    const c = Array.from(randomBytes(n), (b) => ALPHA[b % ALPHA.length]).join("");
    if (!Object.values(db.bets).some((b) => b.code === c) && !db.bookings[c]) return c;
  }
};
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Price a list of selections against the live model. Throws if anything is closed or has moved. */
async function priceSelections(inputs: SelectionInput[], checkOdds: boolean) {
  if (!inputs.length) throw new PaymentError("INVALID_INPUT", "Add a selection first.");
  if (inputs.length > MAX_SELECTIONS) throw new PaymentError("INVALID_INPUT", `A slip can have at most ${MAX_SELECTIONS} selections.`);
  const matches = await getMatchesByIds([...new Set(inputs.map((i) => String(i.matchId)))]);
  const changed: { id: string; odds: number }[] = [];
  const out: BetSelection[] = inputs.map((i) => {
    const m = matches[String(i.matchId)];
    if (!m) throw new PaymentError("SUSPENDED", "A match on your slip is no longer available.", 409);
    const hit = findCell(m, String(i.market), String(i.key));
    if (!hit) throw new PaymentError("SUSPENDED", `${m.home} vs ${m.away}: this market is closed.`, 409);
    if (checkOdds && typeof i.odds === "number" && Math.abs(hit.cell.odds - i.odds) > 0.004)
      changed.push({ id: `${m.id}:${hit.def.id}:${hit.cell.key}`, odds: hit.cell.odds });
    return { matchId: m.id, matchLabel: `${m.home} vs ${m.away}`, market: hit.def.id, key: hit.cell.key, pick: pickLabel(m, hit.def, hit.cell), odds: hit.cell.odds, result: "pending" as const };
  });
  if (changed.length) throw new PaymentError("ODDS_CHANGED", "Odds have changed. Review your slip and try again.", 409, { changed });
  return out;
}

/* ----------------------------------------------------------------- placing */

export async function placeBet(userId: string, input: { type: "single" | "multiple"; stake: number; selections: SelectionInput[] }): Promise<Bet[]> {
  if (input.type !== "single" && input.type !== "multiple") throw new PaymentError("INVALID_INPUT", "Choose Single or Multiple.");
  const sels = await priceSelections(input.selections, true);
  if (input.type === "multiple") {
    if (sels.length < 2) throw new PaymentError("INVALID_INPUT", "A multiple bet needs at least 2 selections.");
    if (new Set(sels.map((s) => s.matchId)).size !== sels.length)
      throw new PaymentError("INVALID_INPUT", "A multiple bet can have only one selection per match.");
  }
  const stake = Math.round(Number(input.stake) * 100);
  if (!Number.isInteger(stake) || stake <= 0) throw new PaymentError("INVALID_AMOUNT", "Enter a valid stake.");

  return getStore().update((db) => {
    const user = db.users[userId];
    if (!user) throw new PaymentError("UNAUTHORIZED", "Please log in to continue.", 401);
    const lim = stakeLimits[user.currency];
    if (stake < lim.min) throw new PaymentError("BELOW_MIN", `Minimum stake is ${(lim.min / 100).toLocaleString()}.`);
    if (stake > lim.max) throw new PaymentError("ABOVE_MAX", `Maximum stake is ${(lim.max / 100).toLocaleString()}.`);

    const c = user.controls;
    if (c?.breakUntil && new Date(c.breakUntil) > new Date())
      throw new PaymentError("BETTING_BLOCKED", `You are on a break until ${new Date(c.breakUntil).toLocaleDateString("en-GB")}.`, 403);
    if (c?.maxStake && stake > c.maxStake * 100) throw new PaymentError("BETTING_BLOCKED", `Your maximum stake per bet is ${c.maxStake}.`, 403);

    const groups = input.type === "multiple" ? [sels] : sels.map((s) => [s]);
    const total = stake * groups.length;
    if (c?.dailyLimit) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const today = db.ledger.filter((e) => e.userId === userId && e.type === "BET_STAKE" && new Date(e.createdAt) >= start).reduce((s, e) => s - e.amount, 0);
      if (today + total > c.dailyLimit * 100) throw new PaymentError("BETTING_BLOCKED", `This would pass your daily stake limit of ${c.dailyLimit}.`, 403);
    }

    const bets: Bet[] = [];
    for (const g of groups) {
      const totalOdds = r2(g.reduce((p, s) => p * s.odds, 1));
      const id = randomUUID();
      const bet: Bet = {
        id,
        code: makeCode(db, 8),
        userId,
        type: input.type,
        stake,
        currency: user.currency,
        selections: g,
        totalOdds,
        potentialWin: Math.min(Math.floor(stake * totalOdds), maxPayout[user.currency]),
        status: "open",
        createdAt: new Date().toISOString(),
      };
      try {
        post(db, { key: `bet:${id}:stake`, userId, currency: user.currency, amount: -stake, type: "BET_STAKE", refType: "bet", refId: id, note: `Bet ${bet.code}` });
      } catch {
        throw new PaymentError("INSUFFICIENT_FUNDS", "Your balance is too low for this bet.");
      }
      db.bets[id] = bet;
      bets.push(bet);
    }
    return bets;
  });
}

/* ------------------------------------------------------------ booking codes */

export async function bookSlip(inputs: SelectionInput[]) {
  const sels = await priceSelections(inputs, false);
  return getStore().update((db) => {
    const code = makeCode(db, 7);
    const now = Date.now();
    for (const [k, b] of Object.entries(db.bookings)) if (new Date(b.expires).getTime() < now) delete db.bookings[k];
    db.bookings[code] = {
      code,
      selections: sels.map((s) => ({ matchId: s.matchId, market: s.market, key: s.key })),
      createdAt: new Date(now).toISOString(),
      expires: new Date(now + BOOKING_DAYS * 86_400_000).toISOString(),
    };
    return { code };
  });
}

/** Look up a ticket code (placed bet, owner only) or a booking code (anyone). */
export async function verifyCode(code: string, userId?: string) {
  const c = code.trim().toUpperCase();
  const found = await getStore().read((db) => ({
    bet: Object.values(db.bets).find((b) => b.code === c),
    booking: db.bookings[c],
  }));
  if (found.bet) {
    if (found.bet.userId !== userId) throw new PaymentError("NOT_FOUND", "No bet found for that code.", 404);
    return { kind: "ticket" as const, bet: found.bet };
  }
  if (found.booking && new Date(found.booking.expires) > new Date()) {
    const matches = await getMatchesByIds(found.booking.selections.map((s) => s.matchId));
    const selections = found.booking.selections.map((s) => {
      const m = matches[s.matchId];
      const hit = m && findCell(m, s.market, s.key);
      return hit && m
        ? { matchId: m.id, matchLabel: `${m.home} vs ${m.away}`, market: hit.def.id, key: hit.cell.key, pick: pickLabel(m, hit.def, hit.cell), odds: hit.cell.odds, open: true }
        : { matchId: s.matchId, matchLabel: "Unavailable", market: s.market, key: s.key, pick: "", odds: 0, open: false };
    });
    return { kind: "booking" as const, code: c, selections, expires: found.booking.expires };
  }
  throw new PaymentError("NOT_FOUND", "No bet found for that code.", 404);
}

export async function listBets(userId: string): Promise<Bet[]> {
  return getStore().read((db) => Object.values(db.bets).filter((b) => b.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

/* --------------------------------------------------------------- settlement */

/** Record a match result and pay out. Idempotent: a bet is settled once. */
export async function settleMatch(matchId: string, r: FinalResult) {
  return getStore().update((db) => {
    let settled = 0;
    for (const bet of Object.values(db.bets)) {
      if (bet.status !== "open") continue;
      let touched = false;
      for (const s of bet.selections) {
        if (s.matchId === matchId && s.result === "pending") {
          s.result = settleSelection(s.market, s.key, r);
          touched = true;
        }
      }
      if (!touched) continue;
      const lost = bet.selections.some((s) => s.result === "lost");
      const pending = bet.selections.some((s) => s.result === "pending");
      if (!lost && pending) continue;
      const now = new Date().toISOString();
      if (lost) {
        bet.status = "lost";
        bet.payout = 0;
      } else {
        const won = bet.selections.filter((s) => s.result === "won");
        if (won.length === 0) {
          bet.status = "void";
          bet.payout = bet.stake;
          post(db, { key: `bet:${bet.id}:refund`, userId: bet.userId, currency: bet.currency, amount: bet.stake, type: "BET_REFUND", refType: "bet", refId: bet.id, note: `Bet ${bet.code} void` });
        } else {
          const odds = r2(won.reduce((p, s) => p * s.odds, 1));
          bet.status = "won";
          bet.payout = Math.min(Math.floor(bet.stake * odds), maxPayout[bet.currency]);
          post(db, { key: `bet:${bet.id}:payout`, userId: bet.userId, currency: bet.currency, amount: bet.payout, type: "BET_PAYOUT", refType: "bet", refId: bet.id, note: `Bet ${bet.code} won` });
        }
      }
      bet.settledAt = now;
      settled++;
    }
    return { settled };
  });
}
