# Paystack setup (what is left once the code is in)

Everything is built. Payments switch on when `PAYSTACK_SECRET_KEY` is set in `.env.local` (and in Vercel for the live site).

1. Paystack dashboard > Settings > API Keys & Webhooks. Copy the **secret** key.
   - `sk_test_...` = no real money. Use this first.
   - `sk_live_...` = real money (needs Paystack to have approved your business).
2. Put it in `.env.local` as `PAYSTACK_SECRET_KEY=...` and restart the server. Never put it in chat, git or `NEXT_PUBLIC_` variables.
3. In the same dashboard page, set the **webhook URL** to the value `GET /api/health` shows as `paystack.webhookUrl`
   (`APP_URL/api/webhooks/paystack`). Paystack must be able to reach it, so `localhost` only works through a tunnel.
   Deposits still complete without the webhook (the redirect back to `/deposit/callback` verifies the payment);
   the webhook is the safety net when the user closes the page early, and it is how withdrawals are confirmed.
4. Withdrawals (Ghana mobile money): Settings > Preferences: enable Transfers and turn **off** "confirm transfers with OTP" for API transfers. Fund the Paystack balance first.
5. For the live site set `APP_URL` to your real https address (no trailing slash) in Vercel, and use the live key.

Check: open `/api/health`. `paystack.mode` should read `test` or `live` and `ready.payments` should be `true`.
