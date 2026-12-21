import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BetCard } from "@/components/pages/BetCard";
import { listBets } from "@/server/bets/service";
import { requireViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Open Bets & Bet History | BetVexa" };

export default async function OpenBets({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const { user, headerUser } = await requireViewer();
  const bets = await listBets(user.id);
  const open = bets.filter((b) => b.status === "open");
  const history = bets.filter((b) => b.status !== "open");
  const showHistory = tab === "history";
  const list = showHistory ? history : open;
  return (
    <>
      <Header user={headerUser} />
      <main className="page">
        <div className="inner">
          <div className="ob-tabs">
            <Link href="/open-bets" className={showHistory ? "" : "on"}>Open Bets ({open.length})</Link>
            <Link href="/open-bets?tab=history" className={showHistory ? "on" : ""}>Bet History</Link>
          </div>
          {list.length === 0 ? (
            <div className="empty-ball">
              <div>⚽</div>
              <b>{showHistory ? "No settled bets yet" : "No bets? No problem!"}</b>
              <p>{showHistory ? "Settled bets will appear here." : "Tap any odds to build your first slip."}</p>
              <Link href="/sports" className="slip-link">Browse matches</Link>
            </div>
          ) : (
            <div className="bc-list">{list.map((b) => <BetCard key={b.id} bet={b} />)}</div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
