import { requireUser } from "@/server/auth";
import { adminSetDisabled, adminSetPassword } from "@/server/admin/service";
import { PaymentError } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

/** POST { action: "password" | "disable" | "enable", password? }. Admin only. */
export async function POST(req: Request, ctx: RouteContext<"/api/admin/users/[id]">) {
  try {
    const me = await requireUser();
    if (me.role !== "admin") throw new PaymentError("UNAUTHORIZED", "Admins only.", 403);
    const { id } = await ctx.params;
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    if (b.action === "password") await adminSetPassword(id, String(b.password ?? ""));
    else if (b.action === "disable") await adminSetDisabled(id, true, me.id);
    else if (b.action === "enable") await adminSetDisabled(id, false, me.id);
    else throw new PaymentError("INVALID_INPUT", "Unknown action.");
    return ok({ done: true });
  } catch (e) {
    return fail(e);
  }
}
