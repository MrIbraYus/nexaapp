import Link from "next/link";
import { ReceiptText } from "lucide-react";
import type { PaymentRecord } from "@/server/payments/types";
import type { LedgerEntry } from "@/server/store/types";
import { money } from "@/server/view";

const STATUS: Record<string, string> = { succeeded: "COMPLETED", pending: "PENDING", processing: "PENDING", failed: "FAILED", cancelled: "CANCELLED" };
const when = (s: string) => new Date(s).toLocaleString("en-US");

/** "WALLET BALANCE" card with Deposit / Withdraw, then TRANSACTION HISTORY. Same layout for /wallet and /transactions. */
const KIND: Record<string, string> = {
  DEPOSIT: "Deposit", WITHDRAWAL_HOLD: "Withdrawal", WITHDRAWAL_RELEASE: "Withdrawal returned", BET_STAKE: "Bet placed",
  BET_PAYOUT: "Bet payout", BET_REFUND: "Bet refund", BONUS: "Bonus", ADJUSTMENT: "Adjustment",
};

export function WalletLedger({ balance, currency, payments, ledger }: { balance: number; currency: "GHS" | "NGN"; payments: PaymentRecord[]; ledger?: LedgerEntry[] }) {
  const rows = ledger ?? null; // /transactions passes the full ledger (deposits, bets, payouts); /wallet shows the payments
  return (
    <div className="inner" style={{ padding: "12px 14px 24px" }}>
      <section className="wb">
        <div>
          <p>WALLET BALANCE</p>
          <strong>{money(balance, currency)}</strong>
        </div>
        <div className="wb-btns">
          <Link href="/deposit" className="g">↓ Deposit</Link>
          <Link href="/withdraw" className="r">↑ Withdraw</Link>
        </div>
      </section>
      <section className="th">
        <h2><ReceiptText size={14} /> TRANSACTION HISTORY</h2>
        {rows ? (
          rows.length === 0 ? (
            <p className="th-empty">Nothing here yet. Deposits, bets and payouts will appear in this ledger.</p>
          ) : (
            <ul>
              {rows.map((e) => (
                <li key={e.id}>
                  <div>
                    <b className={e.amount > 0 ? "pos" : ""}>{e.amount > 0 ? "+" : "-"}{money(Math.abs(e.amount), e.currency)}</b>
                    <small>{KIND[e.type] ?? e.type} · {when(e.createdAt)}</small>
                  </div>
                  <small className="bal">Balance {money(e.balanceAfter, e.currency)}</small>
                </li>
              ))}
            </ul>
          )
        ) : payments.length === 0 ? (
          <p className="th-empty">Nothing here yet. Deposits, bets and payouts will appear in this ledger.</p>
        ) : (
          <ul>
            {payments.map((p) => (
              <li key={p.id}>
                <div>
                  <b className={p.direction === "deposit" ? "pos" : ""}>{p.direction === "deposit" ? "+" : "-"}{money(p.amount, p.currency)}</b>
                  <small>{p.reference}{p.meta?.network ? ` · ${p.meta.network}` : ""} · {when(p.createdAt)}</small>
                </div>
                <span className={`chip c-${p.status}`}>{STATUS[p.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
