/** GET /api/teams/logo?url=<crest url> — fetches a team crest from a trusted host and caches it. */
const HOSTS = [/^crests\.football-data\.org$/, /(^|\.)wikimedia\.org$/, /(^|\.)openligadb\.de$/, /^assets\.dfb\.de$/, /^i\.imgur\.com$/, /^a\.espncdn\.com$/, /^media(-\d)?\.api-sports\.io$/];
const MAX = 600_000;

// Many crests are requested at once (a page of 20 teams). Fetch a few at a time, retry once, and remember results.
const g = globalThis as unknown as { __crests?: Map<string, { type: string; buf: ArrayBuffer }>; __crestQ?: { active: number; wait: (() => void)[] } };
const cache = (g.__crests ??= new Map());
const q = (g.__crestQ ??= { active: 0, wait: [] });
const LIMIT = 3;
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (q.active >= LIMIT) await new Promise<void>((res) => q.wait.push(res));
  q.active++;
  try {
    return await fn();
  } finally {
    q.active--;
    q.wait.shift()?.();
  }
}
async function pull(u: URL) {
  let last: unknown;
  for (let i = 0; i < 2; i++) {
    try {
      return await fetch(u, { redirect: "error", signal: AbortSignal.timeout(10_000), headers: { "user-agent": "BetVexa/1.0 (team crest cache)" } });
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("url") ?? "";
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return new Response("Bad URL", { status: 400 });
  }
  if (u.protocol !== "https:" || u.port || !HOSTS.some((h) => h.test(u.hostname))) return new Response("Host not allowed", { status: 400 });
  try {
    let hit = cache.get(u.href);
    if (!hit) {
      const r = await slot(() => pull(u));
      const type = r.headers.get("content-type") ?? "";
      if (!r.ok || !type.startsWith("image/")) return new Response("Not found", { status: 404 });
      const buf = await r.arrayBuffer();
      if (buf.byteLength > MAX) return new Response("Too large", { status: 413 });
      hit = { type, buf };
      if (cache.size > 800) cache.delete(cache.keys().next().value!);
      cache.set(u.href, hit);
    }
    const { type, buf } = hit;
    return new Response(buf, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=604800, s-maxage=604800, immutable",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch {
    return new Response("Unavailable", { status: 502 });
  }
}
