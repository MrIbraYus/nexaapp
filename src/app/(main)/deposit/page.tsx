import Link from "next/link";
import { Wallet, X } from "lucide-react";
import { PaymentForm } from "@/components/wallet/PaymentForm";
import { feeBps, limits, currencySymbol } from "@/server/payments/config";
import { requireViewer, money } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Deposit | BetVexa" };

export default async function DepositPage() {
  const { user, wallet } = await requireViewer();
  const l = limits[wallet.currency].deposit;
  return (
    <main className="pf-page">
      <div className="pf-wrap">
        <section className="pf-card">
          <header>
            <h1><Wallet size={16} /> MAKE A DEPOSIT</h1>
            <Link href="/account" aria-label="Close"><X size={15} /></Link>
          </header>
          <PaymentForm direction="deposit" currency={wallet.currency} symbol={currencySymbol[wallet.currency]} country={user.country}
            min={l.min / 100} max={l.max / 100} balance={wallet.balance / 100} feePct={feeBps.deposit / 100} defaultPhone={user.phone ?? ""} />
        </section>
        <div className="pf-bal"><span>Wallet balance</span><b>{money(wallet.balance, wallet.currency)}</b></div>
      </div>
    </main>
  );
}
