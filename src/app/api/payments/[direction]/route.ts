import { requireUser } from "@/server/auth";
import { createDeposit, createWithdrawal } from "@/server/payments/service";
import { PaymentError, type PaymentMethod } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

/**
 * While developing, send the customer back to the address they are actually using (e.g. the PC's Wi-Fi IP
 * when testing from a phone) instead of the APP_URL in .env. Only private/local hosts, never in production.
 */
function devReturnBase(req: Request): string | undefined {
  if (process.env.NODE_ENV === "production") return undefined;
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  const name = host.replace(/:\d+$/, "");
  const priv = name === "localhost" || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(name) || name.endsWith(".local");
  return priv ? `http://${host}` : undefined;
}

const METHODS: PaymentMethod[] = ["mobile_money", "card", "bank_transfer"];

export async function POST(req: Request, ctx: RouteContext<"/api/payments/[direction]">) {
  try {
    const { direction } = await ctx.params;
    if (direction !== "deposit" && direction !== "withdraw") throw new PaymentError("NOT_FOUND", "Unknown route.", 404);

    const user = await requireUser();
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const amountMajor = Number(body.amount);
    const method = (METHODS.includes(body.method as PaymentMethod) ? body.method : "mobile_money") as PaymentMethod;
    if (!Number.isFinite(amountMajor)) throw new PaymentError("INVALID_AMOUNT", "Enter a valid amount.");

    const input = {
      userId: user.id,
      amountMajor,
      method,
      phone: typeof body.phone === "string" ? body.phone.slice(0, 20) : undefined,
      network: typeof body.network === "string" ? body.network.slice(0, 20) : undefined,
      destination: typeof body.destination === "string" ? body.destination.slice(0, 60) : undefined,
      idempotencyKey: req.headers.get("idempotency-key") ?? undefined,
      returnBase: devReturnBase(req),
    };
    const payment = direction === "deposit" ? await createDeposit(input) : await createWithdrawal(input);
    return ok(payment, 201);
  } catch (e) {
    return fail(e);
  }
}
