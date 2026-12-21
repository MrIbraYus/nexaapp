import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { verifyPayment } from "@/server/payments/service";
import { requireViewer, money } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Deposit | BetVexa" };

export default async function Callback({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const ref = String(q.reference ?? q.trxref ?? "");
  const { user, wallet } = await requireViewer();
  let status = "failed";
  let msg = "We could not find this payment.";
  let amount = "";
  try {
    const p = await verifyPayment(ref, user.id);
    status = p.status;
    amount = money(p.amount, p.currency);
    msg = p.status === "succeeded" ? "Your balance has been updated." : p.status === "failed" ? p.failureReason || "The payment was not completed." : "Still processing. Your balance updates when the payment is confirmed.";
  } catch {}
  const Icon = status === "succeeded" ? CheckCircle2 : status === "failed" || status === "cancelled" ? XCircle : Clock;
  return (
    <main className="pf-page">
      <div className="pf-wrap">
        <section className="pf-card">
          <div className="pf-done" data-status={status}>
            <Icon size={44} strokeWidth={1.6} />
            <h2>{status === "succeeded" ? "Deposit completed" : status === "failed" ? "Deposit failed" : "Deposit pending"}</h2>
            {amount && <p>{amount}</p>}
            <p>Reference {ref}</p>
            <p>{msg}</p>
            <Link href="/transactions" className="pf-btn" style={{ display: "grid", placeItems: "center" }}>View transactions</Link>
          </div>
        </section>
        <div className="pf-bal"><span>Wallet balance</span><b>{money(wallet.balance, wallet.currency)}</b></div>
      </div>
    </main>
  );
}
