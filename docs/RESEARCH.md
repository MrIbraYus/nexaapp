# Reference research: sportsbook flow, layout and palette

Source observed: a Ghana-focused mobile-first sportsbook (public pages plus one logged-in account with a GH₵ 0 balance).
Nothing was copied (no code, logo, images or text). This is a description of the flow only.
No bets or real deposits were made.

## 1. Visual system
| Token | Value | Use |
|---|---|---|
| primary | `#e7192d` (red) | Header bar, active states, CTAs, tab underlines |
| live panel | `#1c1f26` | Dark in-play section |
| live subtle | `#2d3039` | Odds buttons and rows on the dark panel |
| odds text | green (~oklch 72% .17 150) | Odds on dark, "Matches" tab, Book Bet button |
| background | near-white (~#f9f9fb) | Page |
| card | white | Cards, forms |
| foreground | ~#1e2025 | Text |
| bottom nav | black | Fixed 5-tab bar |
| fonts | system stack (SF Pro, Roboto, Helvetica) | All text |

Layout: mobile-first (~375-430px), fixed red header, horizontal scrollers (match tiles, league chips),
floating green bet-slip button (bottom right, with count badge), floating red Support pill (bottom left).

## 2. Information architecture
Bottom nav (5): Home · AZ Menu (/sports) · Games · Open Bets · Me (/account)

Header (logged out): logo, search, Join Now, Log in
Header (logged in): logo, search, MyBets, wallet balance chip, log out

Routes: / · /live · /sports (?tab=all|upcoming|booking) · /match/:id · /teams · /standings · /games ·
/virtual (+ /virtual/:game) · /promotions · /verify-bet · /my-matches · /open-bets · /my-bets · /account ·
/wallet · /transactions · /deposit · /withdraw · /profile · /register · /login · /forgot-password · /about

## 3. Pages
**Home**: horizontally scrolling live match tiles (score badge) -> quick-link icons (All Sports, Live,
Load Code, Aviator, Virtuals, Verify Bet) -> coloured category cards (Today's football, next 3 hours,
competitions) -> tabs Featured / Matches / Games / Codes / Virtuals -> league chips -> match cards with
1X2 odds, HOT and BEST ODDS badges -> dark LIVE block (sport tabs, market tabs 1X2 / O/U / DC / 1st Half O/U /
Handicap / Home O/U, rows with score and 3 odds) -> All Live Events -> winners ticker.

**Sports** (/sports): sport tabs (Football, vFootball, Basketball, Tennis), view tabs (Highlights, Today, Countries),
market tabs (1X2, O/U, DC, 1st Half O/U, Handicap, Home O/U, Away O/U), filter button, fixture list.

**Match detail**: header (league, teams, date/time, id), tabs Markets / Stats / Codes, market filter chips
(All, Main, Goals, Half, Bookings, Corners). Markets: 1X2, Over/Under (2.5-5.5), Double Chance, Both Teams to Score,
Draw No Bet, 1st Half 1X2, 1st Half O/U 1.5, Total Goals Odd/Even, Correct Score.

**Bet slip** (bottom sheet): REAL/SIM toggle, balance, clear, settings; tabs Single / Multiple / System;
selection card (market, pick, odds, remove); "People also bet on"; stake input; inline errors (insufficient
balance, minimum stake); extras (Insure: Flexi, 1UP, EarlyGoals); Total Odds, Max Bonus, Potential Win;
Use Gifts; buttons **Book Bet** (creates a code) and **Place Bet**. Empty slip shows the Code Hub:
Recommended codes, My Pins, Recent Codes, and a "load booking code" field.

**Verify Bet**: enter a slip or ticket code -> status and details. Codes valid 30 days.

**Register**: full name, email, country (Ghana GHS / Nigeria NGN), phone with +233 prefix, password with strength
meter, confirm password. Currency is fixed by country.
**Login**: email, password, show password, forgot password link.

**Account**: name, country, balance card with hide toggle; Deposit, Withdraw, Sports Bet History,
Transaction Records, Gifts and Rewards; list: My Matches, My Wallet, My Account (country and email),
Customer Service, Promotions, Transaction History, Log Out.

**Wallet / Transactions**: balance, Deposit, Withdraw, transaction list (amount, ref, method, time, status).

**Deposit**: method Mobile Money; country; network (MTN / Telecel / AirtelTigo); MoMo number prefilled (+233);
amount with MAX, +50/+100/+200/+500; limits min 250, max 100,000, fee 0; TOP UP NOW.

**Withdraw**: method Mobile Money or Bank Transfer; country; network; number; amount with quick-add;
min 1,000, max 500,000; WITHDRAW NOW.

**My Bets**: list (empty state), Responsible betting form (date of birth, daily stake limit, max stake per bet,
take a break in days).

**Promotions**: card list (welcome boost, multi-bet bonus, live, Aviator, Mines).
**Virtuals**: banner carousel, game grid with NEW / POPULAR / INSTANT / SCHEDULED badges.
**Games**: casino grid (empty when I looked).

## 4. Flows
1. Visitor -> browse odds -> tap odds -> slip -> prompted to register/login.
2. Register -> login -> Deposit (MoMo prompt on phone) -> status PENDING -> credited -> balance chip updates.
3. Pick selections -> Single / Multiple / System -> stake -> Place Bet (server checks balance and min stake;
   idempotency key per submission) or Book Bet (shareable code).
4. Bets settle -> payout to wallet -> Withdraw (MoMo or bank).

## 5. Defects seen in the reference (do not reproduce)
- Invented fixtures (negative IDs, made-up teams) mixed with real ones.
- Static, looping "winners" ticker with fixed timestamps (looks fabricated).
- Odds of 200.00 / 1.02 on live matches; scores that do not match the minute.
- Wallet shows a PENDING deposit but Transactions page is empty.
- Deposit minimum 250 vs withdraw minimum 1,000; min stake 250 vs default stake 10.
- Help, Contact and Responsible Gaming all link to /account.
- Blank deposit and withdraw pages during load, no skeletons.
- Withdraw offers Nigeria, deposit does not.
- No licence number or regulator named; no KYC step seen.
- Leftover template names in the code and "MLS" labels on a general sportsbook.

## 6. Decisions needed before UI design
Brand name, logo, tagline, primary colour (keep red or change), country and currency, sports list,
odds provider, virtuals and casino (in scope or later), bonus rules, min/max stake and deposit/withdrawal limits,
support channels, licence details.
