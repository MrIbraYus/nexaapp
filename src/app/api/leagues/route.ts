import { availableLeagues } from "@/server/feed/tables";
import { ok } from "@/server/http";

/** GET /api/leagues — the leagues the current feeds can serve. */
export async function GET() {
  return ok(await availableLeagues());
}
