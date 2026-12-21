import { getCurrentUser } from "@/server/auth";
import { verifyCode } from "@/server/bets/service";
import { fail, ok } from "@/server/http";

export async function GET(req: Request) {
  try {
    const code = new URL(req.url).searchParams.get("code") ?? "";
    const user = await getCurrentUser();
    return ok(await verifyCode(code, user?.id));
  } catch (e) {
    return fail(e);
  }
}
