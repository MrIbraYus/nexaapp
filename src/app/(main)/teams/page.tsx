import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Crest } from "@/components/Crest";
import { LeagueShell } from "@/components/pages/LeagueShell";
import { availableLeagues, getTable } from "@/server/feed/tables";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teams | BetVexa" };

export default async function Teams({ searchParams }: { searchParams: Promise<{ league?: string; q?: string }> }) {
  const sp = await searchParams;
  const leagues = await availableLeagues();
  const code = leagues.some((l) => l.code === sp.league) ? sp.league! : leagues[0]?.code ?? "";
  const [v, table] = await Promise.all([getViewer(), code ? getTable(code) : null]);
  const q = (sp.q ?? "").trim().toLowerCase();
  const teams = (table?.rows ?? []).filter((r) => !q || r.team.toLowerCase().includes(q));
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <LeagueShell active="Teams" title={`${table?.name ?? "League"} Teams`} eyebrow={code.startsWith("espn-") ? "USA · Major League Soccer" : "Football · Clubs"} sub={`${teams.length} clubs`} leagues={leagues} league={code} base="/teams">
        <form className="lg-search" action="/teams">
          <input type="hidden" name="league" value={code} />
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search teams" aria-label="Search teams" />
        </form>
        {teams.length === 0 ? (
          <p className="lg-empty">{table ? "No teams match your search." : "Our football data provider is not responding right now, so teams cannot load. Please try again in a few minutes."}</p>
        ) : (
          <div className="team-grid">
            {teams.map((t) => (
              <div key={t.teamId} className="team-card">
                <Crest short={t.short} src={t.crest} size={48} />
                <b>{t.team}</b>
                <small>{t.short} · {table!.name}</small>
              </div>
            ))}
          </div>
        )}
      </LeagueShell>
      <Footer />
    </>
  );
}
