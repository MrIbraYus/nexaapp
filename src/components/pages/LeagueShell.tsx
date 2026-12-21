import Link from "next/link";

export function LeagueShell({ active, title, eyebrow, sub, leagues, league, base, children }: {
  active: "Teams" | "Standings" | "About"; title: string; eyebrow: string; sub: string;
  leagues: { code: string; name: string }[]; league: string; base: string; children: React.ReactNode;
}) {
  return (
    <main className="lg lg-page">
      <div className="lg-in">
        <nav className="lg-nav" aria-label="League navigation">
          <Link href="/">Home</Link>
          <Link href="/teams" className={active === "Teams" ? "on" : ""}>Teams</Link>
          <Link href="/standings" className={active === "Standings" ? "on" : ""}>Standings</Link>
          <Link href="/about" className={active === "About" ? "on" : ""}>About</Link>
        </nav>
        <p className="lg-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="lg-sub">{sub}</p>
        {leagues.length > 1 && base && (
          <div className="lg-chips" aria-label="Leagues">
            {leagues.map((l) => <Link key={l.code} href={`${base}?league=${l.code}`} className={l.code === league ? "on" : ""}>{l.name}</Link>)}
          </div>
        )}
        {children}
      </div>
    </main>
  );
}
