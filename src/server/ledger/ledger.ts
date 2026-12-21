import { randomUUID } from "node:crypto";
import type { Currency } from "../payments/types";
import type { DB, LedgerEntry, LedgerType } from "../store/types";

/** All functions here run INSIDE store.update(), so each posting is atomic with the change that caused it. */

export function balanceOf(db: DB, userId: string, currency: Currency): number {
  let total = 0;
  for (const e of db.ledger) if (e.userId === userId && e.currency === currency) total += e.amount;
  return total;
}

export type Posting = {
  key: string;
  userId: string;
  currency: Currency;
  amount: number; // signed
  type: LedgerType;
  refType: LedgerEntry["refType"];
  refId: string;
  note?: string;
  /** Debits are refused if they would take the balance below zero. */
  allowNegative?: boolean;
};

/**
 * Append one ledger line. Idempotent: posting the same `key` twice returns the first entry
 * and changes nothing, so retried webhooks and double clicks can never credit twice.
 */
export function post(db: DB, p: Posting): { entry: LedgerEntry; created: boolean } {
  const existing = db.ledger.find((e) => e.key === p.key);
  if (existing) return { entry: existing, created: false };

  const before = balanceOf(db, p.userId, p.currency);
  const after = before + p.amount;
  if (after < 0 && !p.allowNegative) throw new Error("INSUFFICIENT_FUNDS");

  const entry: LedgerEntry = {
    id: randomUUID(),
    key: p.key,
    userId: p.userId,
    currency: p.currency,
    amount: p.amount,
    type: p.type,
    refType: p.refType,
    refId: p.refId,
    note: p.note,
    balanceAfter: after,
    createdAt: new Date().toISOString(),
  };
  db.ledger.push(entry);
  return { entry, created: true };
}

export function entriesFor(db: DB, userId: string, limit = 100): LedgerEntry[] {
  return db.ledger.filter((e) => e.userId === userId).slice(-limit).reverse();
}
