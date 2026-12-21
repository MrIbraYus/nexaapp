import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LiveBlock } from "@/components/home/LiveBlock";
import { getLiveMatches } from "@/lib/fixtures";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live In-Play Betting | BetVexa" };

export default async function Live() {
  const [v, live] = await Promise.all([getViewer(), getLiveMatches()]);
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page"><LiveBlock matches={live} /></main>
      <Footer />
    </>
  );
}
