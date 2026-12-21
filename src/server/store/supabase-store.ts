import { supabaseHeaders, supabaseServiceKey, supabaseUrl } from "../supabase-rest";
import type { DB, Store } from "./types";

/**
 * Supabase implementation of the Store port (tables are created by supabase/betvexa-schema.sql).
 *
 * Layout: one table per collection (bv_users, bv_bets, bv_bookings, bv_sessions, bv_payments),
 * an append-only bv_ledger, and bv_meta holding the id sequence and a version counter.
 *
 * update() is optimistic: it reads the version, loads the tables, applies fn to a copy, then sends only the
 * changes to the database function bv_commit(expected_version, diff). The function locks the version row and
 * refuses the write if anyone committed since we read ("bv_conflict"); we then retry on fresh data.
 * So two requests can never both spend the same balance. Fine for a small platform: every update loads all
 * tables. If you outgrow that, replace the full load with targeted queries per use case.
 */
const MAPS = ["users", "bets", "bookings", "sessions", "payments"] as const;
const table = (m: string) => `bv_${m}`;
const PAGE = 1000;
const MAX_TRIES = 30;

class Conflict extends Error {}

async function call(path: string, init: Omit<RequestInit, "headers"> & { headers?: Record<string, string> } = {}) {
  const key = supabaseServiceKey();
  const r = await fetch(`${supabaseUrl()}/rest/v1/${path}`, {
    ...init,
    headers: supabaseHeaders(key, { "content-type": "application/json", ...(init.headers ?? {}) }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  return r;
}

async function fail(r: Response, what: string): Promise<never> {
  const body = await r.text().catch(() => "");
  if (/bv_conflict/.test(body)) throw new Conflict();
  if (r.status === 404 || /PGRST205|42P01|does not exist/.test(body))
    throw new Error(`BetVexa tables are missing in Supabase (${what}). Run supabase/betvexa-schema.sql in the SQL editor.`);
  throw new Error(`Supabase ${what} failed (${r.status}).`);
}

/** All rows of a table, paged because PostgREST caps a response at 1000 rows. */
async function loadRows<T>(tbl: string, select: string, order: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const r = await call(`${tbl}?select=${select}&order=${order}`, { headers: { range: `${from}-${from + PAGE - 1}`, "range-unit": "items" } });
    if (!r.ok) await fail(r, `reading ${tbl}`);
    const rows = (await r.json()) as T[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

async function loadAll(): Promise<{ db: DB; version: number }> {
  const metaRes = await call("bv_meta?select=key,data");
  if (!metaRes.ok) await fail(metaRes, "reading bv_meta");
  const meta = Object.fromEntries(((await metaRes.json()) as { key: string; data: unknown }[]).map((m) => [m.key, m.data]));
  const version = Number(meta.version ?? 0);

  const [ledger, ...tables] = await Promise.all([
    loadRows<{ data: DB["ledger"][number] }>("bv_ledger", "data", "created_at.asc,id.asc"),
    ...MAPS.map((m) => loadRows<{ id: string; data: unknown }>(table(m), "id,data", "id.asc")),
  ]);
  const maps: Record<string, Record<string, unknown>> = {};
  MAPS.forEach((m, i) => {
    maps[m] = {};
    for (const row of tables[i]) maps[m][row.id] = row.data;
  });
  const db = {
    seq: (meta.seq ?? { payment: 0 }) as DB["seq"],
    ledger: ledger.map((l) => l.data),
    users: maps.users, bets: maps.bets, bookings: maps.bookings, sessions: maps.sessions, payments: maps.payments,
  } as DB;
  return { db, version };
}

const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v)); // drop undefined

export class SupabaseStore implements Store {
  // Updates from this server instance run one at a time, so they never collide with each other.
  // Other instances (e.g. other serverless functions) are still handled by the version check below.
  private queue: Promise<unknown> = Promise.resolve();

  async read<T>(fn: (d: DB) => T): Promise<T> {
    return fn((await loadAll()).db);
  }

  update<T>(fn: (d: DB) => T): Promise<T> {
    const run = this.queue.then(() => this.commit(fn));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async commit<T>(fn: (d: DB) => T): Promise<T> {
    for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
      const { db: before, version } = await loadAll();
      const draft = structuredClone(before);
      const result = fn(draft); // may throw (e.g. insufficient funds): nothing is written then

      const upsert: Record<string, { id: string; data: unknown }[]> = {};
      const del: Record<string, string[]> = {};
      for (const m of MAPS) {
        const a = before[m] as Record<string, unknown>, b = draft[m] as Record<string, unknown>;
        const up = Object.entries(b).filter(([id, v]) => JSON.stringify(a[id]) !== JSON.stringify(v)).map(([id, v]) => ({ id, data: clean(v) }));
        const rm = Object.keys(a).filter((id) => !(id in b));
        if (up.length) upsert[table(m)] = up;
        if (rm.length) del[table(m)] = rm;
      }
      // the ledger is append-only: only new entries are sent
      const known = new Set(before.ledger.map((e) => e.id));
      const ledger = draft.ledger.filter((e) => !known.has(e.id)).map((e) => ({ id: e.id, created_at: e.createdAt, data: clean(e) }));
      const seq = JSON.stringify(before.seq) !== JSON.stringify(draft.seq) ? clean(draft.seq) : null;

      if (!Object.keys(upsert).length && !Object.keys(del).length && !ledger.length && !seq) return result; // nothing changed

      const r = await call("rpc/bv_commit", { method: "POST", body: JSON.stringify({ expected: version, diff: { upsert, delete: del, ledger, seq } }) });
      if (r.ok) return result;
      try {
        await fail(r, "committing changes");
      } catch (e) {
        if (!(e instanceof Conflict)) throw e;
        await new Promise((res) => setTimeout(res, Math.random() * Math.min(500, 25 * 2 ** Math.min(attempt, 5)))); // someone else committed first: back off, retry on fresh data
      }
    }
    throw new Error("The database was busy. Please try again.");
  }
}
