import { availableLeagues, getTable } from "@/server/feed/tables";
import { ok } from "@/server/http";

/** GET /api/standings?league=<code> (defaults to the first available league) */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("league") ?? (await availableLeagues())[0]?.code;
  const t = code ? await getTable(code) : null;
  if (!t) return Response.json({ ok: false, error: { code: "NOT_FOUND", message: "That league is not available." } }, { status: 404 });
  return ok(t);
}
