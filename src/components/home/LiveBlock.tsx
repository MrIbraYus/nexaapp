"use client";

import Link from "next/link";
import { useState } from "react";
import type { Market, Match } from "@/lib/types";
import { marketOdds } from "@/lib/odds";
import { OddsButton } from "../OddsButton";

const sports = ["Football", "Table Tennis", "Tennis", "Basketball", "Volleyball"];
const markets: Market[] = ["1X2", "O/U", "DC", "1st Half O/U", "Handicap", "Home O/U"];
const headers: Record<Market, string[]> = {
  "1X2": ["1", "X", "2"],
  "O/U": ["Over 2.5", "Under 2.5"],
  DC: ["1X", "12", "X2"],
  "1st Half O/U": ["Over 1.5", "Under 1.5"],
  Handicap: ["Home -1", "Away +1"],
  "Home O/U": ["Over 1.5", "Under 1.5"],
  "Away O/U": ["Over 1.5", "Under 1.5"],
  Winner: ["1", "2"],
  Spread: ["Home", "Away"],
};

export function LiveBlock({ matches }: { matches: Match[] }) {
  const [sport, setSport] = useState("Football");
  const [market, setMarket] = useState<Market>("1X2");
  const rows = sport === "Football" ? matches : [];

  return (
    <section className="live" aria-label="Live betting">
      <div className="live-sports">
        <strong>LIVE</strong>
        {sports.map((s) => (
          <button key={s} className={s === sport ? "on" : ""} onClick={() => setSport(s)}>{s}</button>
        ))}
      </div>
      <div className="live-markets">
        {markets.map((mk) => (
          <button key={mk} className={mk === market ? "on" : ""} onClick={() => setMarket(mk)}>{mk}</button>
        ))}
      </div>
      <div className="live-cols" style={{ gridTemplateColumns: `minmax(84px, 1fr) repeat(${headers[market].length}, minmax(0, 112px))` }}>
        <span />
        {headers[market].map((h) => <span key={h}>{h}</span>)}
      </div>
      <div aria-label="Live matches">
        {rows.length === 0 && <p className="live-empty">No live {sport.toLowerCase()} matches right now.</p>}
        {rows.map((m) => {
          const cells = marketOdds(m, market);
          const status = m.status === "HT" ? "HT" : `In-Play ${m.minute}'`;
          return (
            <article key={m.id} className="live-row">
              <p className="live-meta">
                {m.hot && <span className="hot">HOT 🔥</span>}
                <span className="dot" />
                <b>{status}</b>
                <span>{m.league}</span>
              </p>
              <div className="live-grid" style={{ gridTemplateColumns: `minmax(84px, 1fr) repeat(${cells.length}, minmax(0, 112px))` }}>
                <Link href={`/match/${m.id}`} className="live-teams">
                  <span><i>{m.home}</i><b>{m.score?.home ?? 0}</b></span>
                  <span><i>{m.away}</i><b>{m.score?.away ?? 0}</b></span>
                </Link>
                {cells.map((c) => (
                  <OddsButton
                    key={c.key}
                    variant="dark"
                    sel={{ id: `${m.id}:${market}:${c.key}`, matchId: m.id, matchLabel: `${m.home} vs ${m.away}`, market, key: c.key, pick: c.label, odds: c.odds }}
                  />
                ))}
              </div>
            </article>
          );
        })}
      </div>
      <Link href="/live" className="live-all">All Live Events {matches.length} ›</Link>
    </section>
  );
}
