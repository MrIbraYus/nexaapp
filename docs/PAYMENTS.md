# BetVexa payments architecture

Layers: API routes -> `PaymentService` -> `PaymentProvider` (play | paystack) + `Ledger` -> `Store`.

| Piece | File | Notes |
|---|---|---|
| Types, state machine | `src/server/payments/types.ts` | pending -> processing -> succeeded / failed / cancelled (terminal states never change) |
| Rules (limits, fees, starter credits) | `src/server/payments/config.ts` | amounts are integer minor units (pesewas / kobo) |
| Provider port | `types.ts` `PaymentProvider` | initiateDeposit / initiateWithdrawal / verify / parseWebhook |
| Paystack | `providers/paystack.ts` | the only provider |
| Service | `service.ts` | idempotent create, withdrawal holds, webhook + admin resolution |
| Ledger | `src/server/ledger/ledger.ts` | append-only, idempotent by `key`, balance = sum |
| Store port | `src/server/store/` | Supabase when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set (atomic `bv_commit`); JSON file in local dev |
| Auth port | `src/server/auth.ts` | TEMP demo admin user; replace with a database-backed session |

Routes: `GET /api/wallet`, `POST /api/payments/deposit|withdraw` (Idempotency-Key header),
`POST /api/webhooks/[provider]`, `POST /api/admin/payments/[id]` ({approve, reason}).

Payments switch on when `PAYSTACK_SECRET_KEY` is set (see `.env.example`). `GET /api/health` lists which settings are in place.

## Paystack
Deposits: hosted checkout -> `/deposit/callback` verify + signed webhook. Withdrawals: Ghana mobile money transfers
(funds held, released on failure/reversal). Credits only after Paystack confirms and amount matches.
Env: see `.env.example`. Without a key all payment calls return 503. Licensing is the operator's responsibility.
