import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Responsible Gaming | BetVexa" };

export default async function Page() {
  const v = await getViewer();
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page"><div className="inner info" style={{ padding: "16px 14px 28px" }}>
        <h1 className="pg-title">Responsible Gaming</h1>
        <p>You must be 18 or older. Betting can be addictive. Set a daily stake limit, a maximum stake or take a break from <a href="/my-bets">My Bets</a> at any time. Never bet money you cannot afford to lose.</p>
      </div></main>
      <Footer />
    </>
  );
}
