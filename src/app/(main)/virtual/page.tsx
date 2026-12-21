import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { VirtualsLobby } from "@/components/virtuals/VirtualsLobby";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Virtuals | BetVexa" };

export default async function Virtuals() {
  const v = await getViewer();
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page" style={{ padding: 0 }}>
        <VirtualsLobby loggedIn={!!v} />
      </main>
      <Footer />
    </>
  );
}
