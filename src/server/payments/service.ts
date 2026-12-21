import { randomUUID } from "node:crypto";
import { getStore } from "../store";
import type { DB } from "../store/types";
import { balanceOf, entriesFor, post } from "../ledger/ledger";
import { feeBps, limits } from "./config";
import { getProvider } from "./registry";
import {
  PaymentError,
  type Currency,
  type Direction,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentStatus,
  type ProviderResult,
} from "./types";

const TERMINAL: PaymentStatus[] = ["succeeded", "failed", "cancelled"];

/* ------------------------------------------------------------- validation */

function validate(direction: Direction, currency: Currency, amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) throw new PaymentError("INVALID_AMOUNT", "Enter a valid amount.");
  const l = limits[currency][direction];
  if (amount < l.min) throw new PaymentError("BELOW_MIN", `Minimum ${direction} is ${(l.min / 100).toLocaleString()}.`);
  if (amount > l.max) throw new PaymentError("ABOVE_MAX", `Maximum ${direction} is ${(l.max / 100).toLocaleString()}.`);
}

export const toMinor = (major: number) => Math.round(major * 100);

/* ----------------------------------------------- applying provider results */

/** Moves a payment to its new status and posts the matching ledger lines. Runs inside store.update(). */
function applyResult(db: DB, id: string, r: Pick<ProviderResult, "status" | "providerRef" | "nextAction" | "failureReason" | "amount" | "currency">) {
  const p = db.payments[id];
  if (!p) throw new PaymentError("NOT_FOUND", "Payment not found.", 404);
  if (TERMINAL.includes(p.status)) return p; // terminal states never change (safe against repeated webhooks)

  // Never credit a different amount than we asked for.
  if (p.direction === "deposit" && r.status === "succeeded" && r.amount !== undefined && (r.amount !== p.amount || (r.currency && r.currency !== p.currency))) {
    r = { ...r, status: "failed", failureReason: "Amount mismatch. Contact support." };
  }

  p.status = r.status;
  p.providerRef = r.providerRef || p.providerRef;
  p.nextAction = r.nextAction;
  p.failureReason = r.failureReason;
  p.updatedAt = new Date().toISOString();

  if (p.direction === "deposit" && p.status === "succeeded") {
    post(db, {
      key: `payment:${p.id}:credit`,
      userId: p.userId,
      currency: p.currency,
      amount: p.amount - p.fee,
      type: "DEPOSIT",
      refType: "payment",
      refId: p.id,
      note: `Deposit ${p.reference}`,
    });
  }
  if (p.direction === "withdrawal" && (p.status === "failed" || p.status === "cancelled")) {
    post(db, {
      key: `payment:${p.id}:release`,
      userId: p.userId,
      currency: p.currency,
      amount: p.amount + p.fee,
      type: "WITHDRAWAL_RELEASE",
      refType: "payment",
      refId: p.id,
      note: `Withdrawal ${p.reference} returned`,
    });
  }
  return p;
}

/* -------------------------------------------------------------- deposits */

export type MoneyRequest = {
  userId: string;
  amountMajor: number;
  method: PaymentMethod;
  phone?: string;
  network?: string;
  destination?: string;
  idempotencyKey?: string;
  returnBase?: string;
};

export async function createDeposit(req: MoneyRequest): Promise<PaymentRecord> {
  return createPayment("deposit", req);
}

export async function createWithdrawal(req: MoneyRequest): Promise<PaymentRecord> {
  return createPayment("withdrawal", req);
}

async function createPayment(direction: Direction, req: MoneyRequest): Promise<PaymentRecord> {
  const store = getStore();
  const provider = getProvider();
  const key = req.idempotencyKey || randomUUID();
  const amount = toMinor(req.amountMajor);

  // 1) Record the intent (and hold the funds for withdrawals) atomically.
  const created = await store.update((db) => {
    const user = db.users[req.userId];
    if (!user) throw new PaymentError("NOT_FOUND", "Account not found.", 404);

    const dup = Object.values(db.payments).find((p) => p.userId === user.id && p.idempotencyKey === key);
    if (dup) return { payment: dup, replay: true };

    validate(direction, user.currency, amount);
    if (!provider.supports(req.method, direction, user.currency))
      throw new PaymentError("UNSUPPORTED", "That payment method is not available.");

    const fee = Math.round((amount * feeBps[direction]) / 10_000);
    const seq = ++db.seq.payment;
    const now = new Date().toISOString();
    const payment: PaymentRecord = {
      id: randomUUID(),
      reference: `VX-${String(seq).padStart(6, "0")}`,
      userId: user.id,
      direction,
      provider: provider.id,
      method: req.method,
      currency: user.currency,
      amount,
      fee,
      status: "processing",
      idempotencyKey: key,
      meta: { phone: req.phone ?? "", network: req.network ?? "", destination: req.destination ?? "" },
      createdAt: now,
      updatedAt: now,
    };
    db.payments[payment.id] = payment;

    if (direction === "withdrawal") {
      try {
        post(db, {
          key: `payment:${payment.id}:hold`,
          userId: user.id,
          currency: user.currency,
          amount: -(amount + fee),
          type: "WITHDRAWAL_HOLD",
          refType: "payment",
          refId: payment.id,
          note: `Withdrawal ${payment.reference}`,
        });
      } catch {
        throw new PaymentError("INSUFFICIENT_FUNDS", "Your balance is too low for this withdrawal.");
      }
    }
    return { payment, replay: false };
  });

  if (created.replay) return created.payment;

  // 2) Ask the provider (outside the lock: this can be slow with a real provider).
  let result: ProviderResult;
  try {
    const input = {
      paymentId: created.payment.id,
      reference: created.payment.reference,
      userId: req.userId,
      currency: created.payment.currency,
      amount: created.payment.amount,
      method: req.method,
      phone: req.phone,
      network: req.network,
      destination: req.destination,
      returnBase: req.returnBase,
      name: (await store.read((db) => db.users[req.userId]?.name)) || undefined,
      email: (await store.read((db) => db.users[req.userId]?.email)) || undefined,
    };
    result = direction === "deposit" ? await provider.initiateDeposit(input) : await provider.initiateWithdrawal(input);
  } catch (err) {
    result = {
      status: "failed",
      providerRef: "",
      nextAction: { type: "none" },
      failureReason: err instanceof Error ? err.message : "Provider error",
    };
  }

  // 3) Save the outcome and post the ledger lines.
  return store.update((db) => applyResult(db, created.payment.id, result));
}

/* ------------------------------------- webhooks, polling and admin actions */

/** Called by /api/webhooks/[provider] after the provider adapter verified the signature. */
export async function applyProviderEvent(providerRef: string, status: PaymentStatus, failureReason?: string, amount?: number, currency?: string) {
  return getStore().update((db) => {
    const p = Object.values(db.payments).find((x) => x.providerRef === providerRef);
    if (!p) throw new PaymentError("NOT_FOUND", "Unknown payment reference.", 404);
    return applyResult(db, p.id, { status, providerRef, nextAction: { type: "none" }, failureReason, amount, currency });
  });
}

/* ----------------------------------------------------------------- reads */

export async function getWallet(userId: string) {
  return getStore().read((db) => {
    const user = db.users[userId];
    if (!user) throw new PaymentError("NOT_FOUND", "Account not found.", 404);
    const payments = Object.values(db.payments)
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      currency: user.currency,
      balance: balanceOf(db, userId, user.currency),
      payments,
      ledger: entriesFor(db, userId, 100),
    };
  });
}

export async function getBalance(userId: string) {
  return getStore().read((db) => {
    const u = db.users[userId];
    return u ? { currency: u.currency, balance: balanceOf(db, userId, u.currency) } : null;
  });
}

/** Called when the user comes back from the provider page: asks the provider, never trusts the browser. */
export async function verifyPayment(reference: string, userId: string) {
  const store = getStore();
  const p = await store.read((db) => Object.values(db.payments).find((x) => x.reference === reference && x.userId === userId));
  if (!p) throw new PaymentError("NOT_FOUND", "Payment not found.", 404);
  if (TERMINAL.includes(p.status) || p.provider !== "paystack" || !p.providerRef) return p;
  const r = await getProvider(p.provider).verify(p.providerRef);
  return store.update((db) => applyResult(db, p.id, r));
}
