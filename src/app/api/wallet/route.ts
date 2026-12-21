import { settleDueFor } from "@/server/virtuals/service";
import { requireUser } from "@/server/auth";
import { getWallet } from "@/server/payments/service";
import { fail, ok } from "@/server/http";

export async function GET() {
  try {
    const user = await requireUser();
    await settleDueFor(user.id);
    return ok(await getWallet(user.id));
  } catch (e) {
    return fail(e);
  }
}
