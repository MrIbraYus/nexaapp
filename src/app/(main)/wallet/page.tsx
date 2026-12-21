import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WalletLedger } from "@/components/wallet/Ledger";
import { requireViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Wallet & Transactions | BetVexa" };

export default async function WalletPage() {
  const { wallet, headerUser } = await requireViewer();
  return (
    <>
      <Header user={headerUser} />
      <main className="page"><WalletLedger balance={wallet.balance} currency={wallet.currency} payments={wallet.payments} /></main>
      <Footer />
    </>
  );
}
