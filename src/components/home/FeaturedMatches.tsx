"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Match } from "@/lib/types";
import { marketOdds, formatOdds } from "@/lib/odds";
import { formatKickoff } from "@/lib/format";
import { Crest } from "../Crest";
import { OddsButton } from "../OddsButton";

export function FeaturedMatches({ matches }: { matches: Match[] }) {
  const [tab, setTab] = useState<"featured" | "matches">("matches");
  const [league, setLeague] = useState("All leagues");
  const leagues = useMemo(() => ["All leagues", ...Array.from(new Set(matches.map((m) => m.leagueShort)))], [matches]);
  const list = matches.filter((m) => (tab === "featured" ? m.hot || m.bestOdds : true)).filter((m) => league === "All leagues" || m.leagueShort === league);

  return (
    <section aria-label="Featured matches">
      <nav className="feat" aria-label="Featured sections">
        <button className={tab === "featured" ? "on" : ""} onClick={() => setTab("featured")}>Featured</button>
        <button className={tab === "matches" ? "on" : ""} onClick={() => setTab("matches")}>Matches</button>
        <Link href="/games">Games</Link>
        <Link href="/sports?tab=booking">Codes</Link>
        <Link href="/virtual">Virtuals</Link>
      </nav>
      <div className="chips">
        {leagues.map((l) => (
          <button key={l} className={`lchip ${l === league ? "on" : ""}`} onClick={() => setLeague(l)}>
            {l}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="empty">No featured matches right now.</p>
      ) : (
        <div className="mcs">
          {list.map((m) => {
            const { time, day } = formatKickoff(m.kickoff);
            const cells = marketOdds(m, "1X2");
            return (
              <article key={m.id} className="mc">
                <div className="mc-top">
                  {m.hot && <span className="hot">HOT 🔥</span>}
                  {m.bestOdds && <span className="best">BEST ODDS 🏅</span>}
                  <Link href="/sports?tab=all" className="mc-league">{m.league}</Link>
                </div>
                <Link href={`/match/${m.id}`} className="mc-teams">
                  <span className="mc-team"><Crest short={m.homeShort} src={m.homeCrest} size={28} /><b>{m.home}</b></span>
                  <span className="mc-mid"><b>{time}</b> <small>| {day}</small><em>1X2</em></span>
                  <span className="mc-team"><Crest short={m.awayShort} src={m.awayCrest} size={28} /><b>{m.away}</b></span>
                </Link>
                <div className="mc-odds">
                  {cells.map((c) => (
                    <OddsButton
                      key={c.key}
                      variant="card"
                      label={c.label}
                      sel={{ id: `${m.id}:1X2:${c.key}`, matchId: m.id, matchLabel: `${m.home} vs ${m.away}`, market: "1X2", key: c.key, pick: c.key === "1" ? m.home : c.key === "2" ? m.away : "Draw", odds: c.odds }}
                    />
                  ))}
                </div>
                <span hidden>{formatOdds(cells[0].odds)}</span>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
