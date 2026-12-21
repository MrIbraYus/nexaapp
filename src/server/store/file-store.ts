import { promises as fs } from "node:fs";
import path from "node:path";
import type { DB, Store } from "./types";

const emptyDb = (): DB => ({ seq: { payment: 0 }, sessions: {}, bets: {}, bookings: {}, users: {}, payments: {}, ledger: [] });

/** Development store: one JSON file, one writer at a time, atomic replace on save. */
export class FileStore implements Store {
  private queue: Promise<unknown> = Promise.resolve();
  private cache: DB | null = null;

  constructor(private file: string) {}

  private async load(): Promise<DB> {
    if (this.cache) return this.cache;
    try {
      this.cache = { ...emptyDb(), ...JSON.parse(await fs.readFile(this.file, "utf8")) } as DB;
    } catch {
      this.cache = emptyDb();
    }
    return this.cache;
  }

  private async save(db: DB) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmp, this.file);
  }

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job);
    this.queue = run.catch(() => undefined);
    return run;
  }

  read<T>(fn: (db: DB) => T): Promise<T> {
    return this.enqueue(async () => fn(await this.load()));
  }

  update<T>(fn: (db: DB) => T): Promise<T> {
    return this.enqueue(async () => {
      const db = await this.load();
      // Work on a copy so a thrown error leaves the stored data untouched.
      const draft = structuredClone(db);
      const result = fn(draft);
      await this.save(draft);
      this.cache = draft;
      return result;
    });
  }
}
