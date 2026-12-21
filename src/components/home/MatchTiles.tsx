import Link from "next/link";
import type { Match } from "@/lib/types";
import { Crest } from "../Crest";

export function MatchTiles({ matches }: { matches: Match[] }) {
  return (
    <div className="tiles" aria-label="Current match tiles">
      {matches.length === 0 && <p className="empty">No current matches available.</p>}
      {matches.map((m) => (
        <Link key={m.id} href={`/match/${m.id}`} className="tile" aria-label={`${m.home} vs ${m.away}`}>
          {(m.status === "LIVE" || m.status === "HT") && (
            <span className="tile-live">
              LIVE {m.score?.home ?? 0} - {m.score?.away ?? 0}
            </span>
          )}
          <span className="tile-crests">
            <span className="tile-badge"><Crest short={m.homeShort} src={m.homeCrest} size={34} /></span>
            <span className="tile-badge"><Crest short={m.awayShort} src={m.awayCrest} size={34} /></span>
          </span>
          <span className="tile-names">
            {m.homeShort}
            <br />
            vs {m.awayShort}
          </span>
        </Link>
      ))}
    </div>
  );
}
