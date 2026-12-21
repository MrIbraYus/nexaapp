/** What is configured, by name only (never values). Used by /api/health. */
export function envReport() {
  const has = (k: string) => !!process.env[k];
  const groups = {
    app: { APP_URL: has("APP_URL") },
    payments: { PAYSTACK_SECRET_KEY: has("PAYSTACK_SECRET_KEY") },
    database: { SUPABASE_URL: has("SUPABASE_URL"), SUPABASE_SERVICE_ROLE_KEY: has("SUPABASE_SERVICE_ROLE_KEY") },
    admin: { ADMIN_EMAIL: has("ADMIN_EMAIL") },
    fixtures: { FOOTBALL_DATA_ORG_TOKEN: has("FOOTBALL_DATA_ORG_TOKEN") },
  };
  const missing = Object.entries(groups).flatMap(([g, vars]) => Object.entries(vars).filter(([, v]) => !v).map(([k]) => `${g}: ${k}`));
  const key = process.env.PAYSTACK_SECRET_KEY ?? "";
  const appUrl = (process.env.APP_URL ?? "").replace(/\/$/, "");
  const paystack = {
    mode: key.startsWith("sk_live_") ? "live" : key.startsWith("sk_test_") ? "test" : key ? "unrecognised key" : "off",
    webhookUrl: appUrl ? `${appUrl}/api/webhooks/paystack` : null,
    callbackUrl: appUrl ? `${appUrl}/deposit/callback` : null,
    publicAddress: !!appUrl && !/localhost|127\.0\.0\.1|your-domain/.test(appUrl),
  };
  return { paystack, ready: { payments: groups.payments.PAYSTACK_SECRET_KEY, database: Object.values(groups.database).every(Boolean), admin: groups.admin.ADMIN_EMAIL, appUrl: groups.app.APP_URL }, groups, missing };
}
