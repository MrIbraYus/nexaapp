import path from "node:path";
import { FileStore } from "./file-store";
import { SupabaseStore } from "./supabase-store";
import { supabaseServiceConfigured } from "../supabase-rest";
import type { Store } from "./types";

const g = globalThis as unknown as { __vxStore?: Store };

export const databaseConfigured = () => supabaseServiceConfigured();

/** Supabase when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set; otherwise a local JSON file (development only). */
export function getStore(): Store {
  if (!g.__vxStore) {
    if (databaseConfigured()) g.__vxStore = new SupabaseStore();
    else if (process.env.VERCEL || process.env.NODE_ENV === "production")
      throw new Error("No database configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (the server has no writable disk).");
    else g.__vxStore = new FileStore(path.join(process.cwd(), ".data", "db.json"));
  }
  return g.__vxStore;
}
