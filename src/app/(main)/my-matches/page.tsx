import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BetCard } from "@/components/pages/BetCard";
import { listBets } from "@/server/bets/service";
import { requireViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Matches & Bet History | BetVexa" };

export default async function MyMatches() {
  const { user, headerUser } = await requireViewer();
  const bets = await listBets(user.id);
  return (
    <>
      <Header user={headerUser} />
      <main className="page">
        <div className="inner" style={{ padding: "12px 14px 24px" }}>
          <h1 className="pg-title big">MY MATCHES</h1>
          <p className="pg-bal">{bets.length} {bets.length === 1 ? "bet" : "bets"}</p>
          <section className="th" style={{ marginTop: 0 }}>
            {bets.length === 0 ? <p className="th-empty">You have no bets yet. Tap any odds to start a slip.</p> : <div className="bc-list" style={{ padding: 0 }}>{bets.map((b) => <BetCard key={b.id} bet={b} />)}</div>}
          </section>
          <p style={{ textAlign: "center", marginTop: 14 }}><Link href="/my-bets" className="af-links" style={{ color: "var(--green)", fontWeight: 500, fontSize: 12.25 }}>Open full bet history and betting controls</Link></p>
        </div>
      </main>
      <Footer />
    </>
  );
}
