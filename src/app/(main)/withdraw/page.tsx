import Link from "next/link";
import { ArrowLeft, Banknote, Eye, RefreshCw } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PaymentForm } from "@/components/wallet/PaymentForm";
import { limits, currencySymbol } from "@/server/payments/config";
import { requireViewer, money } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Withdraw | BetVexa" };

export default async function WithdrawPage() {
  const { user, wallet } = await requireViewer();
  const l = limits[wallet.currency].withdrawal;
  return (
    <main className="pf-page" style={{ paddingTop: 0 }}>
      <header className="wd-head">
        <Logo size={24.5} color="var(--green)" />
        <div><b>{money(wallet.balance, wallet.currency)}</b><small>Balance</small></div>
      </header>
      <div className="pf-wrap">
        <div className="wd-bar">
          <Link href="/account"><ArrowLeft size={14} /> Back</Link>
          <h1>Wallet &amp; Withdrawals</h1>
          <Link href="/withdraw" aria-label="Refresh" className="rf"><RefreshCw size={14} /></Link>
        </div>
        <section className="pf-card wd-total">
          <p><Banknote size={14} /> TOTAL WALLET BALANCE ({wallet.currency})</p>
          <strong>{money(wallet.balance, wallet.currency)}</strong>
          <Eye size={15} className="eye" />
        </section>
        <section className="pf-card">
          <header><h1><Banknote size={16} /> REQUEST WITHDRAWAL</h1></header>
          <PaymentForm direction="withdraw" currency={wallet.currency} symbol={currencySymbol[wallet.currency]} country={user.country}
            min={l.min / 100} max={l.max / 100} balance={wallet.balance / 100} feePct={0} defaultPhone={user.phone ?? ""} />
        </section>
      </div>
    </main>
  );
}
