import { envReport } from "@/server/env";
import { ok } from "@/server/http";

/** GET /api/health — which settings are in place (names only, no values). */
export async function GET() {
  return ok(envReport());
}
