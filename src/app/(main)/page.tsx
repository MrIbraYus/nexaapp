import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MatchTiles } from "@/components/home/MatchTiles";
import { QuickLinks } from "@/components/home/QuickLinks";
import { CategoryCards } from "@/components/home/CategoryCards";
import { FeaturedMatches } from "@/components/home/FeaturedMatches";
import { LiveBlock } from "@/components/home/LiveBlock";
import { Winners } from "@/components/home/Winners";
import { MlsNav } from "@/components/home/MlsNav";
import { SportsBoard } from "@/components/home/SportsBoard";
import { getViewer } from "@/server/view";
import { getLiveMatches, getUpcomingMatches } from "@/lib/fixtures";

export const dynamic = "force-dynamic";

export default async function Home() {
  const viewer = await getViewer();
  const [live, upcoming] = await Promise.all([getLiveMatches(), getUpcomingMatches()]);
  return (
    <>
      <Header user={viewer?.headerUser ?? null} />
      <main className="page">
        {/* live games first; when none are on, the next kick-offs, like the reference */}
        <MatchTiles matches={(live.length ? live : upcoming).slice(0, 8)} />
        <QuickLinks />
        <CategoryCards />
        <FeaturedMatches matches={upcoming} />
        <LiveBlock matches={live} />
        <SportsBoard matches={upcoming} />
        <MlsNav />
        <Winners />
      </main>
      <Footer />
    </>
  );
}
