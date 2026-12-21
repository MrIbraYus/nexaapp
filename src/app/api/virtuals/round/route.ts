import { gameBySlug, isRound } from "@/server/virtuals/catalog";
import { buildRound, cycleMs, resolveRound, roundInfo } from "@/server/virtuals/rounds";
import { fail, ok } from "@/server/http";
import { PaymentError } from "@/server/payments/types";

export const dynamic = "force-dynamic";

/**
 * Three rounds at once, like BetNexa: `next` (betting open, prices only), `live` (the round now being played,
 * betting on it is closed so its result may be sent and is animated by the page) and `last` (finished).
 */
export async function GET(req: Request) {
  try {
    const slug = new URL(req.url).searchParams.get("slug") ?? "";
    const g = gameBySlug(slug);
    if (!g || !isRound(g)) throw new PaymentError("NOT_FOUND", "Unknown game.", 404);
    const info = roundInfo(g);
    const C = cycleMs(g);
    const pack = (round: number) => (round > 0 ? { round, events: buildRound(g, round), results: resolveRound(g, round) } : null);
    // winners of the last 10 finished dog races, newest first
    const history = g.kind === "dogs" || g.kind === "mix"
      ? Array.from({ length: 10 }, (_, i) => info.round - 2 - i).filter((r) => r > 0).map((r) => {
          const dog = buildRound(g, r).find((e) => e.kind === "dogs")!;
          const res = resolveRound(g, r).find((x) => x.idx === dog.idx)!;
          return { round: r, win: Number(res.winners.Win) };
        })
      : null;
    return ok({
      history,
      now: Date.now(), slug: g.slug, title: g.title, kind: g.kind, cycle: C,
      round: info.round, closesAt: info.closesAt,
      next: { round: info.round, events: buildRound(g, info.round) },
      live: pack(info.round - 1) && { ...pack(info.round - 1)!, startedAt: info.start, endsAt: info.closesAt },
      last: pack(info.round - 2),
    });
  } catch (e) {
    return fail(e);
  }
}
