/**
 * Shared access to Supabase over HTTPS (PostgREST). Server-side only: the service-role key
 * bypasses row-level security, so it must never reach the browser (no NEXT_PUBLIC_ prefix).
 */
export const supabaseUrl = () => (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
export const supabaseServiceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const supabaseServiceConfigured = () => !!(supabaseUrl() && supabaseServiceKey());

export function supabaseHeaders(key: string, extra: Record<string, string> = {}): Record<string, string> {
  // Legacy keys are JWTs and go in both headers; the new sb_secret_/sb_publishable_ keys are not JWTs and go in apikey only.
  const h: Record<string, string> = { apikey: key, ...extra };
  if (key.startsWith("eyJ")) h.authorization = `Bearer ${key}`;
  return h;
}
