import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/** Last good copy of feed data on disk, so a provider outage or a restart does not empty the site. */
const dir = path.join(os.tmpdir(), "betvexa-feed");

export async function saveSnapshot(name: string, data: unknown) {
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${name}.json`), JSON.stringify(data));
  } catch {
    /* read-only disk: the in-memory copy still works */
  }
}

export async function loadSnapshot<T>(name: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path.join(dir, `${name}.json`), "utf8")) as T;
  } catch {
    return null;
  }
}
