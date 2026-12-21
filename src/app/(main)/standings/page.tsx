import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Crest } from "@/components/Crest";
import { LeagueShell } from "@/components/pages/LeagueShell";
import { availableLeagues, getTable } from "@/server/feed/tables";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "League Standings | BetVexa" };

export default async function Standings({ searchParams }: { searchParams: Promise<{ league?: string }> }) {
  const sp = await searchParams;
  const leagues = await availableLeagues();
  const code = leagues.some((l) => l.code === sp.league) ? sp.league! : leagues[0]?.code ?? "";
  const [v, table] = await Promise.all([getViewer(), code ? getTable(code) : null]);
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <LeagueShell active="Standings" title="League standings" eyebrow={code.startsWith("espn-") ? "USA · Major League Soccer" : "Football · Table"} sub={table?.name ?? "League"} leagues={leagues} league={code} base="/standings">
        {!table || table.rows.length === 0 ? (
          <p className="lg-empty">{table ? "No standings yet." : "Our football data provider is not responding right now, so standings cannot load. Please try again in a few minutes."}</p>
        ) : (
          <table className="st">
            <thead><tr><th>#</th><th>Team</th><th>P</th><th className="hide-s">W</th><th className="hide-s">D</th><th className="hide-s">L</th><th className="hide-s">GF</th><th className="hide-s">GA</th><th>GD</th><th>Pts</th></tr></thead>
            <tbody>
              {table.rows.map((r) => (
                <tr key={r.teamId}>
                  <td>{r.pos}</td>
                  <td><span className="tm"><Crest short={r.short} src={r.crest} size={20} />{r.team}</span></td>
                  <td>{r.played}</td><td className="hide-s">{r.won}</td><td className="hide-s">{r.drawn}</td><td className="hide-s">{r.lost}</td>
                  <td className="hide-s">{r.gf}</td><td className="hide-s">{r.ga}</td><td>{r.gd > 0 ? `+${r.gd}` : r.gd}</td><td className="pts">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </LeagueShell>
      <Footer />
    </>
  );
}
