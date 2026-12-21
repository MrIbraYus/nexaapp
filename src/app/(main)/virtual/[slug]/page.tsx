import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { RoundGame } from "@/components/virtuals/RoundGame";
import { InstantGame } from "@/components/virtuals/InstantGame";
import { gameBySlug, isRound } from "@/server/virtuals/catalog";
import { JACKPOT, jackpotRtp, spinOdds } from "@/server/virtuals/service";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";

export default async function VirtualGame({ params }: PageProps<"/virtual/[slug]">) {
  const { slug } = await params;
  const g = gameBySlug(slug);
  if (!g) notFound();
  const v = await getViewer();
  const info = { slug: g.slug, title: g.title, kind: g.kind, blurb: g.blurb };
  const cur = v ? (v.wallet.currency === "NGN" ? "₦" : "GH₵") : "GH₵";
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page" style={{ padding: 0 }}>
        {isRound(g) ? (
          <RoundGame game={info} loggedIn={!!v} currency={cur} />
        ) : (
          <InstantGame game={info} loggedIn={!!v} currency={cur} spin={spinOdds} jackpot={JACKPOT} rtp={Math.round(jackpotRtp * 1000) / 10} />
        )}
      </main>
      <Footer />
    </>
  );
}
