/**
 * GRAND PRIZE WINNERS
 * -------------------
 * Everything for this section lives in this one file: the data, the markup and the styles.
 * Edit the CONFIG and STYLES below to change how it looks. Nothing else needs touching.
 *
 * It is used on the home page and on /sports (<Winners />).
 * Only real, settled, paid-out winning bets are shown (see src/server/bets/winners.ts).
 * With fewer than MIN_TO_LOOP winners the row is static; from MIN_TO_LOOP it scrolls forever.
 */
import { Trophy } from "lucide-react";
import { recentWinners } from "@/server/bets/winners";
import { money } from "@/server/view";

/* ------------------------------ CONFIG ------------------------------ */
const TITLE = "Grand Prize Winners";
const EMPTY_TEXT = "No winners yet. The first big win will show here.";
const MIN_TO_LOOP = 4; // start scrolling when there are at least this many winners
const SECONDS_PER_CARD = 4; // lower = faster scroll
const CURRENCY_LABEL: Record<string, string> = { "GH₵": "GHS" }; // how the amount is written

/* ------------------------------ STYLES ------------------------------ */
const STYLES = `
.gpw {
  /* change these to restyle the section */
  --gpw-card-bg: oklch(.26 .016 270);
  --gpw-amount: oklch(.72 .19 150);
  --gpw-text: #fff;
  --gpw-muted: #777b83;
  --gpw-card-w: 200px;
  --gpw-card-h: 60px;
  --gpw-gap: 12px;

  padding: 14px 10.5px 18px;
  background: var(--bg, #f4f5f7);
}
.gpw h2 { font-size: 15px; font-weight: 700; margin-bottom: 8px; }
.gpw-empty { font-size: 12.25px; color: var(--gpw-muted); padding: 6px 0; }

.gpw-row { display: flex; overflow: hidden; }
.gpw-track { display: flex; gap: var(--gpw-gap); width: max-content; }
.gpw-row.is-moving .gpw-track { animation: gpw-scroll calc(var(--n) * ${SECONDS_PER_CARD}s) linear infinite; }
.gpw-row.is-moving:hover .gpw-track { animation-play-state: paused; }
@keyframes gpw-scroll { to { transform: translateX(calc(-50% - var(--gpw-gap) / 2)); } }

.gpw-item { flex: none; width: var(--gpw-card-w); }
.gpw-card {
  position: relative;
  width: 100%;
  height: var(--gpw-card-h);
  padding: 8px 14px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1px;
  overflow: hidden;
  border-radius: 6px 6px 20px 20px;
  background: var(--gpw-card-bg);
  color: var(--gpw-text);
}
.gpw-cup { position: absolute; right: -6px; top: 50%; width: 84px; height: 84px; transform: translateY(-50%); color: #fff; opacity: .14; }
.gpw-who, .gpw-in { position: relative; font-size: 11px; font-weight: 700; line-height: 1.2; color: var(--gpw-text); }
.gpw-amt { position: relative; font-size: 15px; font-weight: 800; font-style: italic; line-height: 1.25; color: var(--gpw-amount); }
.gpw-time { display: block; margin: 3px 0 0 2px; font-style: normal; font-size: 10.5px; color: var(--gpw-muted); }
`;

/* ------------------------------ HELPERS ------------------------------ */
function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

function amount(a: number, currency: Parameters<typeof money>[1]) {
  let s = money(a, currency);
  for (const [from, to] of Object.entries(CURRENCY_LABEL)) s = s.replace(from, to);
  return s;
}

/* ------------------------------ COMPONENT ------------------------------ */
export async function Winners() {
  const list = await recentWinners();
  const moving = list.length >= MIN_TO_LOOP;
  const cards = moving ? [...list, ...list] : list; // duplicated so the loop is seamless

  return (
    <section className="gpw" aria-label={TITLE}>
      <style>{STYLES}</style>
      <h2>{TITLE}</h2>
      {list.length === 0 ? (
        <p className="gpw-empty">{EMPTY_TEXT}</p>
      ) : (
        <div className={`gpw-row${moving ? " is-moving" : ""}`}>
          <div className="gpw-track" style={{ ["--n" as string]: list.length }}>
            {cards.map((w, i) => (
              <div key={i} className="gpw-item" aria-hidden={i >= list.length || undefined}>
                <div className="gpw-card">
                  <Trophy className="gpw-cup" strokeWidth={1.2} aria-hidden />
                  <span className="gpw-who">{w.mask} won</span>
                  <b className="gpw-amt">{amount(w.amount, w.currency)}</b>
                  <span className="gpw-in">in {w.sport}</span>
                </div>
                <em className="gpw-time">{ago(w.at)}</em>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
