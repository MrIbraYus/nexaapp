import { createHash, createHmac, randomBytes } from "node:crypto";

/**
 * Randomness for the virtual games.
 *
 * - Instant games (Lucky Numbers, Spin Da' Bottle, Jackpot) draw with the operating system's secure random
 *   generator at the moment the bet is placed.
 * - Round games (football, basketball, dogs) derive each round from a server-side secret, so a round's result is
 *   fixed before betting opens, cannot be influenced by any bet, and cannot be guessed by players.
 *
 * Set VIRTUALS_SECRET in .env.local to a long random string. If it is missing a key is derived from the
 * database key, which is fine, but a dedicated secret is cleaner.
 */
const secret = () =>
  process.env.VIRTUALS_SECRET ||
  createHash("sha256").update(`vx-virtuals:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? "local-dev"}`).digest("hex");

/** Uniform number in [0, 1) from the system secure generator. */
export const rand = () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48;
export const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

/** Deterministic stream (sfc32) seeded from HMAC(secret, label). Same label, same numbers. */
export function seeded(label: string): () => number {
  const h = createHmac("sha256", secret()).update(label).digest();
  let a = h.readUInt32LE(0), b = h.readUInt32LE(4), c = h.readUInt32LE(8), d = h.readUInt32LE(12);
  const next = () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

export function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
