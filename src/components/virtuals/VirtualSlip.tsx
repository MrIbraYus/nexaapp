"use client";

import Link from "next/link";
import { Bookmark, ChevronDown, CircleDot, Ticket, Trash2, X, ChevronRight } from "lucide-react";
import { fmt } from "./useWallet";

export type SlipSel = { idx: number; market: string; key: string; odds: number; label: string; title: string };

type Props = {
  sels: SlipSel[]; open: boolean; setOpen: (o: boolean) => void;
  type: "single" | "multiple"; setType: (t: "single" | "multiple") => void;
  stake: string; setStake: (s: string) => void;
  remove: (s: SlipSel) => void; clear: () => void;
  currency: string; balance: number | null; loggedIn: boolean; roundOpen: boolean;
  busy: boolean; msg: string; receipt: string[] | null; closeReceipt: () => void; onPlace: () => void;
  min: number; max: number;
};

/** The virtuals bet slip: same layout and rules as the sportsbook slip, fed by the current round's prices. */
export function VirtualSlip(p: Props) {
  const { sels, type, stake } = p;
  if (!sels.length && !p.receipt) return null;

  const n = Number(stake);
  const multi = type === "multiple";
  const distinct = new Set(sels.map((s) => s.idx)).size === sels.length;
  const count = multi ? 1 : sels.length;
  const totalStake = (Number.isFinite(n) ? n : 0) * count;
  const totalOdds = Math.round(sels.reduce((x, s) => x * s.odds, 1) * 100) / 100;
  const potential = multi ? n * totalOdds : sels.reduce((x, s) => x + n * s.odds, 0);
  const problem = multi && sels.length < 2 ? "Add another selection for a multiple bet" : multi && !distinct ? "A multiple bet can have only one selection per event" : "";
  const stakeOk = Number.isFinite(n) && n >= p.min && n <= p.max;
  const funds = p.balance === null || p.balance >= totalStake * 100;
  const valid = !problem && stakeOk && p.roundOpen && funds;

  if (!p.open && !p.receipt)
    return (
      <button type="button" className="fab vs-fab" aria-label={`Open bet slip, ${sels.length} selections`} onClick={() => p.setOpen(true)}>
        <Ticket size={26} strokeWidth={1.8} />
        <span className="count">{sels.length}</span>
      </button>
    );

  return (
    <div className="slip-wrap">
      <button className="slip-back" aria-label="Collapse bet slip" onClick={() => (p.receipt ? p.closeReceipt() : p.setOpen(false))} />
      <section className="slip" role="dialog" aria-label="Bet slip">
        <header className="slip-head">
          <div className="slip-top">
            <span className="slip-count">{sels.length}</span>
            <div className="slip-mode"><button className="on" aria-label="Real betting">REAL</button></div>
            <button className="slip-x" aria-label="Collapse bet slip" onClick={() => (p.receipt ? p.closeReceipt() : p.setOpen(false))}><ChevronDown size={22} /></button>
            <span className="slip-bal">{p.currency} {p.balance !== null ? fmt(p.balance) : "0.00"}</span>
          </div>
          <div className="slip-tools">
            <button aria-label="Clear all selections" onClick={p.clear}><Trash2 size={19} /></button>
          </div>
          <div className="slip-tabs vs-tabs2" role="tablist" aria-label="Bet types">
            <button role="tab" aria-selected={type === "single"} className={type === "single" ? "on" : ""} onClick={() => p.setType("single")}>Single</button>
            <button role="tab" aria-selected={type === "multiple"} className={type === "multiple" ? "on" : ""} onClick={() => p.setType("multiple")}>Multiple</button>
          </div>
        </header>

        {p.receipt ? (
          <div className="slip-done">
            <Bookmark size={40} />
            <h3>Bet placed</h3>
            {p.receipt.map((c) => <div key={c} className="vs-ticket"><small>TICKET ID</small><b>{c}</b></div>)}
            <p>Your bet is open until the round has been played. Winnings are paid automatically.</p>
            <Link href="/open-bets" className="slip-link">View open bets</Link>
            <button className="slip-link" style={{ background: "#6a6b72" }} onClick={p.closeReceipt}>Keep playing</button>
          </div>
        ) : (
          <>
            <div className="slip-body">
              {sels.map((s) => (
                <div key={`${s.idx}${s.market}`} className="slip-sel">
                  <button aria-label={`Remove ${s.label}`} onClick={() => p.remove(s)}><X size={20} strokeWidth={1.6} /></button>
                  <div>
                    <b><CircleDot size={15} />{s.label}</b>
                    <p>{s.title}</p>
                    <small>{s.market}</small>
                  </div>
                  <strong>{s.odds.toFixed(2)}</strong>
                </div>
              ))}
              {(problem || sels.length === 1) && <p className="slip-hint">{problem || "Add another selection for a multiple bet"}</p>}
              <div className="slip-stake">
                <label htmlFor="vs-stake">Total Stake{!multi && sels.length > 1 ? ` (${sels.length} × ${stake || 0})` : ""}</label>
                <span className="cur">{p.currency}</span>
                <input id="vs-stake" inputMode="decimal" value={stake} onChange={(e) => p.setStake(e.target.value.replace(/[^\d.]/g, ""))} aria-label={`Stake (${p.currency})`} />
              </div>
              {!p.loggedIn ? <Link href="/login" className="slip-signin">Sign in <ChevronRight size={14} /></Link> : <p className="slip-lim">Min {p.currency} {p.min} · Max {p.currency} {p.max.toLocaleString()}</p>}
              {p.loggedIn && !funds && n > 0 && <p className="slip-err">Your balance is too low. <Link href="/deposit">Deposit</Link></p>}
              {!p.roundOpen && <p className="slip-err">Betting on this round has closed. Your selections will clear for the next round.</p>}
              <dl className="slip-sum">
                <div><dt>Total Odds</dt><dd>{multi || sels.length === 1 ? totalOdds.toFixed(2) : "—"}</dd></div>
                <div className="win"><dt>Potential Win</dt><dd>{fmt(Math.round((potential || 0) * 100))}</dd></div>
              </dl>
              {p.msg && <p className="slip-err" role="alert">{p.msg}</p>}
            </div>
            <footer className="slip-foot vs-foot">
              <button className="place" disabled={(p.loggedIn && !valid) || p.busy || !stakeOk && p.loggedIn} onClick={p.onPlace}>{p.busy ? "Please wait…" : p.loggedIn ? "Place Bet" : "Log in to bet"}</button>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
