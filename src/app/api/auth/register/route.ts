import { registerUser } from "@/server/auth";
import { PaymentError } from "@/server/payments/types";
import { fail, ok } from "@/server/http";

const bad = (m: string) => new PaymentError("INVALID_INPUT", m, 400);

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const name = String(b.name ?? "").trim();
    const email = String(b.email ?? "").trim().toLowerCase();
    const country = b.country === "NG" ? "NG" : b.country === "GH" ? "GH" : null;
    const phone = String(b.phone ?? "").replace(/[\s-]/g, "").replace(/^0/, "");
    const password = String(b.password ?? "");

    if (name.length < 2 || name.length > 60) throw bad("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) throw bad("Enter a valid email address.");
    if (!country) throw bad("Choose your country.");
    if (!/^\d{8,11}$/.test(phone)) throw bad("Enter a valid phone number.");
    if (password.length < 8 || password.length > 100) throw bad("Password must be at least 8 characters.");
    if (b.confirm !== undefined && b.confirm !== password) throw bad("Passwords do not match.");

    const user = await registerUser({ name, email, country, phone, password });
    // No session here: the new user signs in on the login page.
    return ok({ id: user.id }, 201);
  } catch (e) {
    return fail(e);
  }
}
