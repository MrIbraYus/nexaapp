import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LeagueShell } from "@/components/pages/LeagueShell";
import { getViewer } from "@/server/view";

export const metadata = { title: "About MLS Coverage | BetVexa" };

export default async function About() {
  const v = await getViewer();
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <LeagueShell active="About" title="About MLS coverage" eyebrow="USA · Major League Soccer" sub="" leagues={[]} league="" base="">
        <div className="lg-about">
          <p>Major League Soccer is the top-flight men&apos;s soccer competition in the United States and Canada. ESPN identifies it as MLS with the competition code usa.1.</p>
          <p>Club information and conference standings are supplied by ESPN. Figures reflect the latest available provider update and may lag completed matches. Missing statistics are shown as unavailable rather than estimated.</p>
          <p>BetVexa is not affiliated with ESPN or Major League Soccer. Team names and badges belong to their respective owners.</p>
        </div>
      </LeagueShell>
      <Footer />
    </>
  );
}
