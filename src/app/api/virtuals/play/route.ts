import { requireUser } from "@/server/auth";
import { playInstant } from "@/server/virtuals/service";
import { fail, ok } from "@/server/http";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = (await req.json().catch(() => ({}))) as { slug?: string; stake?: number; picks?: unknown; pick?: unknown };
    return ok(await playInstant(user.id, { slug: String(b.slug), stake: Number(b.stake), picks: b.picks, pick: b.pick }));
  } catch (e) {
    return fail(e);
  }
}
