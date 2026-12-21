import Link from "next/link";
import { ShieldCheck, Ticket, Wallet } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ControlsForm } from "@/components/pages/Forms";
import { BetCard } from "@/components/pages/BetCard";
import { listBets } from "@/server/bets/service";
import { requireViewer, money } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Bets | BetVexa" };

export default async function MyBets() {
  const { user, wallet, headerUser } = await requireViewer();
  const bets = await listBets(user.id);
  return (
    <>
      <Header user={headerUser} />
      <main className="page">
        <div className="inner" style={{ padding: "12px 14px 24px" }}>
          <section className="wb">
            <div><p>WALLET BALANCE</p><strong>{money(wallet.balance, wallet.currency)}</strong></div>
            <div className="wb-btns"><Link href="/wallet" className="o"><Wallet size={11} /> Wallet</Link><Link href="/transactions" className="r">History</Link></div>
          </section>
          <section className="th"><h2><Ticket size={14} /> MY BETS</h2>{bets.length === 0 ? <p className="th-empty">No bets yet. Add selections to your slip and place your first bet.</p> : <div className="bc-list">{bets.map((b) => <BetCard key={b.id} bet={b} />)}</div>}</section>
          <section className="th">
            <h2><ShieldCheck size={14} /> RESPONSIBLE BETTING</h2>
            <p className="th-note">You must be 18 or older to bet. Set your own limits or take a break at any time.</p>
            {user.controls?.breakUntil && new Date(user.controls.breakUntil) > new Date() && <p className="th-warn">You are on a break until {new Date(user.controls.breakUntil).toLocaleDateString("en-US")}.</p>}
            <ControlsForm c={user.controls ?? {}} />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
