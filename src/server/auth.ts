import { cookies } from "next/headers";
import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getStore } from "./store";
import type { User } from "./store/types";
import { PaymentError } from "./payments/types";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "vx_session";
const SESSION_DAYS = 30;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/* ---------------------------------------------------------------- passwords */

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(pw: string, stored?: string): Promise<boolean> {
  if (!stored) return false;
  const [saltHex, keyHex] = stored.split(":");
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(pw, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ------------------------------------------------------------------ throttle */

const fails = new Map<string, { n: number; until: number }>();
export function checkThrottle(key: string) {
  const f = fails.get(key);
  if (f && f.n >= 8 && f.until > Date.now()) throw new PaymentError("RATE_LIMITED", "Too many attempts. Try again in a few minutes.", 429);
}
export function noteFailure(key: string) {
  const f = fails.get(key);
  fails.set(key, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 15 * 60_000 });
}
export const clearFailures = (key: string) => void fails.delete(key);

/* ---------------------------------------------------------------- accounts */

export type RegisterInput = { name: string; email: string; country: "GH" | "NG"; phone: string; password: string };

export async function registerUser(i: RegisterInput): Promise<User> {
  const passwordHash = await hashPassword(i.password);
  return getStore().update((db) => {
    const email = i.email.toLowerCase();
    if (Object.values(db.users).some((u) => u.email.toLowerCase() === email))
      throw new PaymentError("CONFLICT", "An account with this email already exists.", 409);
    const user: User = {
      id: randomUUID(),
      name: i.name,
      email,
      phone: i.phone,
      country: i.country,
      currency: i.country === "NG" ? "NGN" : "GHS",
      role: process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.toLowerCase() === email ? "admin" : "user",
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    db.users[user.id] = user;
    return user;
  });
}

export async function findByEmail(email: string): Promise<User | undefined> {
  return getStore().read((db) => Object.values(db.users).find((u) => u.email.toLowerCase() === email.toLowerCase()));
}

/* ----------------------------------------------------------------- sessions */

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await getStore().update((db) => {
    // drop expired sessions while we are here
    for (const [k, v] of Object.entries(db.sessions)) if (new Date(v.expires) < new Date()) delete db.sessions[k];
    db.sessions[sha(token)] = { userId, expires: expires.toISOString() };
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await getStore().update((db) => void delete db.sessions[sha(token)]);
  jar.delete(SESSION_COOKIE);
}

/** The signed-in user, or null. Never returns the password hash. */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getStore().read((db) => {
    const s = db.sessions[sha(token)];
    if (!s || new Date(s.expires) < new Date()) return null;
    const u = db.users[s.userId];
    if (!u || u.disabled) return null;
    const { passwordHash: _omit, ...safe } = u;
    void _omit;
    return safe as User;
  });
}

export async function requireUser(): Promise<User> {
  const u = await getCurrentUser();
  if (!u) throw new PaymentError("UNAUTHORIZED", "Please log in to continue.", 401);
  return u;
}
