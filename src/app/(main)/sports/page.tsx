import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SportsBoard } from "@/components/home/SportsBoard";
import { Winners } from "@/components/home/Winners";
import { getUpcomingMatches } from "@/lib/fixtures";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sports Betting Markets | BetVexa" };

export default async function Sports() {
  const [v, upcoming] = await Promise.all([getViewer(), getUpcomingMatches("all")]);
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page"><SportsBoard matches={upcoming} />
        <Winners /></main>
      <Footer />
    </>
  );
}
