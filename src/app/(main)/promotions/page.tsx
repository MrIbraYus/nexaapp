import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Promotions | BetVexa" };

// Only things the site really offers: no bonus or boost is advertised because none exists.
const cards = [
  { t: "LIVE. EVERY MINUTE.", d: "In-play football scores and odds, updated through the day.", c: "GO LIVE", h: "/live" },
  { t: "BUILD A BET", d: "Combine selections from different matches into one slip.", c: "BUILD A BET", h: "/sports" },
  { t: "VIRTUAL FOOTBALL", d: "A new round every few minutes, bet and watch the result.", c: "PLAY VIRTUALS", h: "/virtual/vfootball" },
  { t: "LOAD A CODE", d: "Got a booking code from a friend? Load it onto your slip.", c: "LOAD CODE", h: "/sports?tab=booking" },
  { t: "VERIFY A CODE", d: "Check the status of a betslip or ticket code.", c: "VERIFY", h: "/verify-bet" },
];

export default async function Promotions() {
  const v = await getViewer();
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page">
        <div className="inner wide" style={{ padding: "14px 14px 24px" }}>
          <h1 className="pg-title big">PROMOTIONS</h1>
          <p className="pg-bal">Offers running right now</p>
          <div className="promo-grid">
            {cards.map((c) => (
              <article key={c.t} className="promo">
                <h2>{c.t}</h2><p>{c.d}</p><Link href={c.h}>{c.c}</Link>
              </article>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
