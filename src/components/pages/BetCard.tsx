import type { Bet } from "@/server/store/types";
import { money } from "@/server/view";

const LABEL = { open: "OPEN", won: "WON", lost: "LOST", void: "VOID" } as const;

export function BetCard({ bet }: { bet: Bet }) {
  return (
    <article className="bc">
      <header>
        <b>{bet.type === "multiple" ? `Multiple (${bet.selections.length})` : "Single"}</b>
        <span className={`chip bc-${bet.status}`}>{LABEL[bet.status]}</span>
      </header>
      {bet.selections.map((s, i) => (
        <div key={i} className="bc-sel">
          <div><b>{s.pick}</b><p>{s.matchLabel}</p><small>{s.market}</small></div>
          <div style={{ textAlign: "right" }}><b>{s.odds.toFixed(2)}</b>{s.result !== "pending" && <small className={`r-${s.result}`}>{s.result.toUpperCase()}</small>}</div>
        </div>
      ))}
      <dl>
        <div><dt>Stake</dt><dd>{money(bet.stake, bet.currency)}</dd></div>
        <div><dt>Total odds</dt><dd>{bet.totalOdds.toFixed(2)}</dd></div>
        <div><dt>{bet.status === "open" ? "Potential win" : "Paid out"}</dt><dd>{money(bet.status === "open" ? bet.potentialWin : bet.payout ?? 0, bet.currency)}</dd></div>
      </dl>
      <footer>Ticket {bet.code} · {new Date(bet.createdAt).toLocaleString("en-US")}</footer>
    </article>
  );
}
