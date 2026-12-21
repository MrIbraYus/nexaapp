import type { Currency, PaymentRecord } from "../payments/types";

export type BetSelection = {
  matchId: string;
  matchLabel: string;
  market: string;
  key: string;
  pick: string;
  odds: number;
  result: "pending" | "won" | "lost" | "void";
};

export type Bet = {
  id: string;
  /** Ticket code shown to the user and accepted by Verify Bet. */
  code: string;
  userId: string;
  type: "single" | "multiple";
  stake: number;
  currency: Currency;
  selections: BetSelection[];
  totalOdds: number;
  potentialWin: number;
  status: "open" | "won" | "lost" | "void";
  payout?: number;
  createdAt: string;
  settledAt?: string;
  /** Set on bets from the virtual games. Round games settle once the round has ended (settleAt). */
  virtual?: { slug: string; round?: number; settleAt?: string };
};

/** A saved slip ("Book Bet"). Valid for 30 days. */
export type Booking = {
  code: string;
  selections: { matchId: string; market: string; key: string }[];
  createdAt: string;
  expires: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  country: "GH" | "NG";
  currency: Currency;
  role: "user" | "admin";
  phone?: string;
  /** Set by an admin: the account cannot sign in or bet. */
  disabled?: boolean;
  /** scrypt hash "salt:key" (hex). Never sent to the browser. */
  passwordHash?: string;
  /** Responsible-betting controls the user set. */
  controls?: { dob?: string; dailyLimit?: number; maxStake?: number; breakUntil?: string };
  createdAt: string;
};

export type LedgerType =
  | "DEPOSIT"
  | "WITHDRAWAL_HOLD"
  | "WITHDRAWAL_RELEASE"
  | "BET_STAKE"
  | "BET_PAYOUT"
  | "BET_REFUND"
  | "BONUS"
  | "ADJUSTMENT";

/** Append-only. Balance = sum of amounts. Never edited or deleted. */
export type LedgerEntry = {
  id: string;
  /** Unique per business event, makes posting idempotent (e.g. "payment:abc:credit"). */
  key: string;
  userId: string;
  currency: Currency;
  amount: number; // signed minor units
  type: LedgerType;
  refType: "payment" | "bet" | "admin" | "system";
  refId: string;
  note?: string;
  balanceAfter: number;
  createdAt: string;
};

export type DB = {
  seq: { payment: number; bet?: number };
  bets: Record<string, Bet>;
  bookings: Record<string, Booking>;
  /** key = sha256(session token) */
  sessions: Record<string, { userId: string; expires: string }>;
  users: Record<string, User>;
  payments: Record<string, PaymentRecord>;
  ledger: LedgerEntry[];
};

/**
 * Storage port. The app only uses these two calls, so the file store used in development
 * can be replaced by a database implementation (Supabase) without touching business code.
 */
export interface Store {
  read<T>(fn: (db: DB) => T): Promise<T>;
  /** Runs fn with exclusive access and persists the changes atomically. */
  update<T>(fn: (db: DB) => T): Promise<T>;
}
