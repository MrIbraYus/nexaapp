"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BarChart3, ChevronDown, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import type { Market, Match, MarketDef, OddsCell } from "@/lib/types";
import { catalog, pickLabel } from "@/lib/odds";
import { formatKickoff } from "@/lib/format";
import { OddsButton } from "../OddsButton";

const SPORTS = ["Football", "vFootball", "Basketball", "Volleyball", "Tennis"] as const;
const SPORT_KEY: Record<string, string> = { Football: "football", Basketball: "basketball", Volleyball: "volleyball" };
const VIEWS = ["Highlights", "Today", "Countries"] as const;
const MARKETS: Market[] = ["1X2", "O/U", "DC", "1st Half O/U", "Handicap", "Home O/U", "Away O/U"];
const HEAD: Record<Market, string[]> = {
  "1X2": ["1", "X", "2"],
  "O/U": ["Line", "Over", "Under"],
  DC: ["1X", "12", "X2"],
  "1st Half O/U": ["Over 1.5", "Under 1.5"],
  Handicap: ["Home -1.5", "Away +1.5"],
  "Home O/U": ["Over 1.5", "Under 1.5"],
  "Away O/U": ["Over 1.5", "Under 1.5"],
  Winner: ["1", "2"],
  Spread: ["Home", "Away"],
};
const BK_MARKETS: Market[] = ["Winner", "O/U", "Spread"];

const COUNTRY: [RegExp, string][] = [
  [/english/i, "England"], [/german/i, "Germany"], [/italian/i, "Italy"], [/spanish|la ?liga/i, "Spain"], [/french/i, "France"],
  [/dutch/i, "Netherlands"], [/portug/i, "Portugal"], [/brazil/i, "Brazil"], [/belgian/i, "Belgium"], [/romanian/i, "Romania"],
  [/uefa|fifa|european|world cup|champions|nations|friendl/i, "International"],
];
const countryOf = (league: string) => COUNTRY.find(([r]) => r.test(league))?.[1] ?? "Other";

const accraDay = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Africa/Accra" });

function ouLines(def?: MarketDef) {
  const lines = new Set<number>();
  for (const c of def?.cells ?? []) lines.add((c as OddsCell & { line: number }).line);
  return [...lines].sort((a, b) => a - b);
}

export function SportsBoard({ matches: all }: { matches: Match[] }) {
  const router = useRouter();
  const [sport, setSport] = useState<(typeof SPORTS)[number]>("Football");
  const [view, setView] = useState<(typeof VIEWS)[number]>(() => (all.some((m) => accraDay(m.kickoff) === accraDay(new Date())) ? "Today" : "Highlights"));
  const [market, setMarket] = useState<Market>("1X2");
  const bk = sport === "Basketball" || sport === "Volleyball"; // team sports with Winner / O/U / Spread markets
  const matches = useMemo(() => all.filter((m) => (m.sport ?? "football") === SPORT_KEY[sport]), [all, sport]);
  const pickSport = (s: (typeof SPORTS)[number]) => { if (s === "vFootball") return router.push("/virtual/vfootball"); setSport(s); setMarket(s === "Basketball" || s === "Volleyball" ? "Winner" : "1X2"); setLines({}); setHidden(new Set()); setCountry("All countries"); };
  const [country, setCountry] = useState("All countries");
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [panel, setPanel] = useState(false);
  const [lines, setLines] = useState<Record<string, number>>({});

  const leagues = useMemo(() => [...new Set(matches.map((m) => m.league))].sort(), [matches]);
  const countries = useMemo(() => ["All countries", ...[...new Set(matches.map((m) => countryOf(m.league)))].sort((a, b) => (a === "International" ? 1 : b === "International" ? -1 : a.localeCompare(b)))], [matches]);

  const rows = useMemo(() => {
    let list = matches.filter((m) => !hidden.has(m.league));
    if (view === "Today") list = list.filter((m) => accraDay(m.kickoff) === accraDay(new Date()));
    else if (view === "Highlights") {
      const top = list.filter((m) => m.hot || m.bestOdds);
      list = top.length ? top : list.slice(0, 10);
    } else if (country !== "All countries") list = list.filter((m) => countryOf(m.league) === country);
    return list;
  }, [matches, hidden, view, country]);

  const cols = HEAD[market];
  const grid = { gridTemplateColumns: `repeat(${cols.length}, ${market === "O/U" ? "minmax(0,1fr)" : "minmax(0,1fr)"})` };
  const empty = sport !== "Football" && !bk ? `${sport} matches are not available yet.` : view === "Today" ? "No matches today. Check Highlights or Countries for what is coming up." : "No matches available right now.";

  return (
    <section className="sb" aria-label="Sports">
      <header className="sb-head">
        <h2>Sports</h2>
        <span className="sb-div" />
        <nav className="sb-sports" aria-label="Sports">
          {SPORTS.map((s) => <button key={s} type="button" className={s === sport ? "on" : ""} onClick={() => pickSport(s)}>{s}</button>)}
        </nav>
        <button type="button" className="sb-filter" aria-label="Filter leagues" aria-expanded={panel} onClick={() => setPanel((v) => !v)}>
          <SlidersHorizontal size={15} />
        </button>
      </header>

      {panel && (
        <div className="sb-panel" role="dialog" aria-label="Filter leagues">
          <div className="sb-panel-h"><b>Leagues</b><button type="button" aria-label="Close" onClick={() => setPanel(false)}><X size={16} /></button></div>
          <div className="sb-panel-b">
            {leagues.map((l) => (
              <label key={l}><input type="checkbox" checked={!hidden.has(l)} onChange={() => setHidden((h) => { const n = new Set(h); if (n.has(l)) n.delete(l); else n.add(l); return n; })} />{l}</label>
            ))}
            {!leagues.length && <p>No leagues to filter yet.</p>}
          </div>
          <div className="sb-panel-f"><button type="button" onClick={() => setHidden(new Set())}>Reset</button><button type="button" className="go" onClick={() => setPanel(false)}>Done</button></div>
        </div>
      )}

      <div className="sb-views" role="tablist">
        {VIEWS.map((v) => <button key={v} role="tab" aria-selected={v === view} type="button" className={v === view ? "on" : ""} onClick={() => setView(v)}>{v}</button>)}
      </div>

      {view === "Countries" && (
        <div className="chips sb-countries">
          {countries.map((c) => <button key={c} type="button" className={`lchip ${c === country ? "on" : ""}`} onClick={() => setCountry(c)}>{c}</button>)}
        </div>
      )}

      <div className="sb-markets" role="tablist">
        {(bk ? BK_MARKETS : MARKETS).map((m) => <button key={m} role="tab" aria-selected={m === market} type="button" className={m === market ? "on" : ""} onClick={() => setMarket(m)}>{m}</button>)}
      </div>

      <div className="sb-cols"><span />
        <div style={grid}>{cols.map((c) => <i key={c}>{c}</i>)}</div><span />
      </div>

      {(sport !== "Football" && !bk) || rows.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        rows.map((m) => {
          const cat = catalog(m);
          const def = bk && market === "Spread" ? cat.find((d) => d.id.startsWith("SP")) : cat.find((d) => d.id === market);
          const label = `${m.home} vs ${m.away}`;
          const { time } = formatKickoff(m.kickoff);
          const ol = market === "O/U" ? ouLines(def) : [];
          const line = lines[m.id] && ol.includes(lines[m.id]) ? lines[m.id] : bk ? ol[Math.floor(ol.length / 2)] : ol.includes(2.5) ? 2.5 : ol[0];
          const cells = !def ? [] : market === "O/U" ? def.cells.filter((c) => (c as OddsCell & { line: number }).line === line) : def.cells;
          return (
            <article key={m.id} className="sb-row">
              <div className="sb-info">
                <div className="sb-meta">
                  {m.hot ? <span className="hot">HOT 🔥</span> : m.bestOdds ? <span className="best">BEST ODDS 🏅</span> : null}
                  <b>{time}</b><span>ID {m.id.replace(/\D/g, "").slice(-5)}</span><span>{m.league}</span>
                </div>
                <Link href={`/match/${m.id}`} className="sb-teams"><span>{m.home}</span><span>{m.away}</span></Link>
                <div className="sb-foot">
                  <Link href={`/match/${m.id}`} className="sb-more">+{Math.max(0, cat.length - 1)} <ChevronRight size={11} /></Link>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <Link href={`/match/${m.id}`} aria-label={`Open ${label}`} className="sb-bolt"><img src="/images/bolt.png" alt="" /></Link>
                </div>
              </div>
              <div className="sb-odds" style={grid}>
                {market === "O/U" && (
                  <span className="sb-line">
                    {ol.length ? (
                      <><select aria-label="Goal line" value={line} onChange={(e) => setLines((s) => ({ ...s, [m.id]: Number(e.target.value) }))}>{ol.map((l) => <option key={l} value={l}>{l}</option>)}</select><ChevronDown size={11} /></>
                    ) : <em>— <ChevronDown size={11} /></em>}
                  </span>
                )}
                {market === "O/U" ? [0, 1].map((i) => {
                  const c = cells[i];
                  return c && def ? <OddsButton key={c.key} variant="mint" sel={{ id: `${m.id}:O/U:${c.key}`, matchId: m.id, matchLabel: label, market: "O/U", key: c.key, pick: pickLabel(m, def, c), odds: c.odds }} /> : <span key={i} className="sb-na">—</span>;
                }) : cells.length ? cells.map((c) => (
                  <OddsButton key={c.key} variant="mint" sel={{ id: `${m.id}:${def!.id}:${c.key}`, matchId: m.id, matchLabel: label, market: def!.id, key: c.key, pick: pickLabel(m, def!, c), odds: c.odds }} />
                )) : cols.map((c) => <span key={c} className="sb-na">—</span>)}
              </div>
              <Link href={`/match/${m.id}`} className="sb-stats" aria-label="Match details"><BarChart3 size={13} /></Link>
            </article>
          );
        })
      )}
    </section>
  );
}
