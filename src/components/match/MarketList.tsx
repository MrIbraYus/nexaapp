"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Info, Star } from "lucide-react";
import { OddsButton } from "../OddsButton";
import type { MarketDef } from "@/lib/types";

type Props = {
  matchId: string;
  matchLabel: string;
  home: string;
  away: string;
  markets: MarketDef[];
  sport?: "football" | "basketball" | "volleyball";
  stats: { home: number; draw: number; away: number; over25: number; btts: number; xgHome: number; xgAway: number };
};

const FILTERS = ["All", "Main", "Goals", "Half", "Points"] as const;
const pickOf = (def: MarketDef, c: MarketDef["cells"][number], home: string, away: string) =>
  def.id === "1X2" || def.id === "DNB" || def.id === "1H1X2" ? (c.key === "1" ? home : c.key === "2" ? away : "Draw") : def.id === "O/U" ? `${c.long} ${(c as { line?: number }).line}` : def.id === "Winner" ? (c.key === "1" ? home : away) : def.id.startsWith("SP") ? `${c.key === "H" ? home : away} ${c.long.split(" ")[1]}` : c.long;

export function MarketList({ matchId, matchLabel, home, away, markets, stats, sport }: Props) {
  const bk = sport === "basketball" || sport === "volleyball";
  const [tab, setTab] = useState<"Markets" | "Stats" | "Codes">("Markets");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const list = markets.filter((m) => filter === "All" || m.group === filter);
  const sel = (def: MarketDef, c: MarketDef["cells"][number]) => ({
    id: `${matchId}:${def.id}:${c.key}`, matchId, matchLabel, market: def.id, key: c.key, pick: pickOf(def, c, home, away), odds: c.odds,
  });

  return (
    <>
      <div className="mp-tabs">
        {(["Markets", "Stats", "Codes"] as const).map((t) => <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      {tab === "Markets" && (
        <>
          <div className="mp-filter">
            {FILTERS.filter((f) => (bk ? f === "All" || f === "Main" || f === "Points" : f !== "Points")).map((f) => <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
          {markets.length === 0 && <p className="mp-empty">Betting is closed for this match.</p>}
          {list.map((def) => (
            <section key={def.id} className="mk">
              <header onClick={() => setShut((s) => ({ ...s, [def.id]: !s[def.id] }))}>
                <ChevronDown size={14} className={shut[def.id] ? "shut" : ""} />
                <b>{def.title}</b><Info size={13} />
                <Star size={16} className="star" />
              </header>
              {!shut[def.id] && (
                def.layout === "ou" ? (
                  <div className="mk-ou">
                    <span /><span className="h">Over</span><span className="h">Under</span>
                    {def.cells.filter((c) => c.key.startsWith("O")).map((o) => {
                      const u = def.cells.find((c) => c.key === `U${o.key.slice(1)}`)!;
                      return (
                        <div key={o.key} className="mk-ou-row">
                          <span className="line">{(o as { line?: number }).line}</span>
                          <OddsButton variant="mint" sel={sel(def, o)} />
                          <OddsButton variant="mint" sel={sel(def, u)} />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className={`mk-row ${def.layout === "cs" ? "cs" : ""}`}>
                    {def.cells.map((c) => <OddsButton key={c.key} variant="mint" label={c.long} sel={sel(def, c)} />)}
                  </div>
                )
              )}
            </section>
          ))}
        </>
      )}

      {tab === "Stats" && (
        <section className="mk-stats">
          <p className="note">Model estimates from team ratings. Not bookmaker odds, not a prediction guarantee.</p>
          {(bk ? [[home, stats.home], [away, stats.away]] : [[home, stats.home], ["Draw", stats.draw], [away, stats.away]]).map(([n, v]) => (
            <div key={String(n)} className="bar"><span>{n}</span><i><u style={{ width: `${v}%` }} /></i><b>{v}%</b></div>
          ))}
          <dl>
            {bk ? (
              sport === "volleyball" ? (
                <div><dt>Over 3.5 sets</dt><dd>{stats.over25}%</dd></div>
              ) : (
                <div><dt>Expected points</dt><dd>{stats.xgHome} - {stats.xgAway}</dd></div>
              )
            ) : (
              <>
                <div><dt>Expected goals</dt><dd>{stats.xgHome} - {stats.xgAway}</dd></div>
                <div><dt>Over 2.5 goals</dt><dd>{stats.over25}%</dd></div>
                <div><dt>Both teams to score</dt><dd>{stats.btts}%</dd></div>
              </>
            )}
          </dl>
        </section>
      )}

      {tab === "Codes" && (
        <section className="mk-stats">
          <p className="note">Build a slip, tap Book Bet and share the booking code. Anyone can check or load a code from Verify Bet.</p>
          <Link href="/verify-bet" className="slip-link" style={{ display: "inline-block" }}>Open Verify Bet</Link>
        </section>
      )}
    </>
  );
}
