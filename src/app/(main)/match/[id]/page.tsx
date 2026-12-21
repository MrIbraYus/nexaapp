import Link from "next/link";
import { notFound } from "next/navigation";
import { Bell, Home, List } from "lucide-react";
import { Crest } from "@/components/Crest";
import { MarketList } from "@/components/match/MarketList";
import { getMatchById } from "@/lib/fixtures";
import { formatKickoff } from "@/lib/format";
import { catalog, modelStats } from "@/lib/odds";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const m = await getMatchById((await params).id);
  return { title: m ? `${m.home} vs ${m.away} | BetVexa` : "Match Details | BetVexa" };
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const m = await getMatchById((await params).id);
  if (!m) notFound();
  const { time } = formatKickoff(m.kickoff);
  const d = new Date(m.kickoff);
  const isLive = m.status === "LIVE" || m.status === "HT";
  return (
    <main className="mp">
      <header className="mp-bar"><b>Details</b><Link href="/" aria-label="Home"><Home size={20} /></Link></header>
      <section className="mp-hero">
        {m.hot && <span className="mp-hot">HOT 🔥</span>}
        <Link href="/sports" className="mp-switch"><span>Switch match</span><List size={14} /></Link>
        <Link href="/sports" className="mp-league">{m.sport === "basketball" ? "Basketball" : m.sport === "volleyball" ? "Volleyball" : "Football"} : {m.league.toUpperCase()}</Link>
        <div className="mp-teams">
          <div><Crest short={m.homeShort} src={m.homeCrest} size={44} /><b>{m.home}</b></div>
          <div className="mid">
            {isLive ? (
              <>
                <em>{m.status === "HT" ? "HT" : `${m.minute}'`}</em>
                <strong>{m.score?.home ?? 0} - {m.score?.away ?? 0}</strong>
              </>
            ) : (
              <>
                <small>{d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Africa/Accra" })}</small>
                <small>{d.toLocaleDateString("en-GB", { weekday: "long", timeZone: "Africa/Accra" })}</small>
                <span className="time">{time}</span>
              </>
            )}
            <Bell size={16} className="bell" />
          </div>
          <div><Crest short={m.awayShort} src={m.awayCrest} size={44} /><b>{m.away}</b></div>
        </div>
        <p className="mp-id">ID {m.id}{!isLive && " · Live In-Play Available"}</p>
      </section>
      <MarketList matchId={m.id} matchLabel={`${m.home} vs ${m.away}`} home={m.home} away={m.away} markets={catalog(m)} stats={modelStats(m)} sport={m.sport} />
    </main>
  );
}
