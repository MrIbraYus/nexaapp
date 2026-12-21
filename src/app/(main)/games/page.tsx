import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { GamesLobby } from "@/components/games/GamesLobby";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Casino Games | BetVexa" };

export default async function Games() {
  const v = await getViewer();
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page"><div className="gl-wrap">
        <h1 className="gl-title">CASINO GAMES</h1>
        <p className="gl-sub">Play with your BetVexa wallet</p>
        <GamesLobby />
      </div></main>
      <Footer />
    </>
  );
}
