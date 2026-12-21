# BetVexa

A sports betting and virtual games web app for Ghana and Nigeria, built with Next.js (App Router), React and TypeScript, with Supabase as the database and Paystack for payments.

## Features

- Sports: football, basketball and volleyball fixtures with model odds, a bet slip, booking codes and automatic settlement
- Virtual games: instant and scheduled rounds with live, results and bet-slip flows
- Casino game lobby
- Wallet, deposits and withdrawals through Paystack
- Accounts, responsible-betting controls and an admin area
- League tables and teams (MLS and other leagues)

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your own values
npm run dev
```

Open http://localhost:3000.

Configuration lives only in `.env.local`, which is git-ignored. See `.env.example` for the list of variables and what each one does. Never commit real keys or tokens.

## Database

Run `supabase/betvexa-schema.sql` once in the Supabase SQL editor. All tables are prefixed `bv_`.

## More documentation

- `docs/PAYSTACK-SETUP.md`: connecting Paystack
- `docs/PAYMENTS.md`: how payments are handled
