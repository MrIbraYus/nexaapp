import { checkThrottle, clearFailures, noteFailure, startSession, verifyPassword } from "@/server/auth";
import { getStore } from "@/server/store";
import { PaymentError } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const email = String(b.email ?? "").trim().toLowerCase();
    const password = String(b.password ?? "");
    checkThrottle(email);
    const user = await getStore().read((db) => Object.values(db.users).find((u) => u.email.toLowerCase() === email));
    // Same message and work whether the email exists or not.
    const good = await verifyPassword(password, user?.passwordHash);
    if (!user || !good) {
      noteFailure(email);
      throw new PaymentError("UNAUTHORIZED", "Incorrect email or password.", 401);
    }
    if (user.disabled) throw new PaymentError("UNAUTHORIZED", "This account has been disabled. Contact support.", 403);
    clearFailures(email);
    await startSession(user.id);
    return ok({ id: user.id, name: user.name });
  } catch (e) {
    return fail(e);
  }
}
