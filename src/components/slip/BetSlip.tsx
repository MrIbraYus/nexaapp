"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Bookmark, ChevronDown, ChevronRight, CircleDot, FileText, Gift, History, Info, Pin, Settings, Trash2, X } from "lucide-react";
import { useSlip } from "@/lib/slip";

type Me = { balance: number; currency: "GHS" | "NGN" } | null;
type Receipt = { kind: "placed" | "booked"; codes: string[] } | null;
const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const LIMITS = { GHS: { min: 1, max: 10000 }, NGN: { min: 100, max: 1000000 } };

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="dlg-wrap" role="dialog" aria-label={title}>
      <button className="dlg-back" aria-label="Close" onClick={onClose} />
      <div className="dlg">
        <button className="dlg-x" aria-label="Close" onClick={onClose}><X size={16} /></button>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}

const LS_RECENT = "vx-recent-codes";
const LS_PINS = "vx-pins";
const readList = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) ?? "[]"); } catch { return []; } };

/** Opens the Load Code panel when a page is visited with ?tab=booking (the home "Load Code" link). */
function BookingTrigger() {
  const q = useSearchParams();
  const openCode = useSlip((s) => s.openCode);
  const on = q.get("tab") === "booking";
  useEffect(() => { if (on) openCode(); }, [on, openCode]);
  return null;
}

export function BetSlip() {
  return (
    <>
      <Suspense fallback={null}><BookingTrigger /></Suspense>
      <BetSlipInner />
    </>
  );
}

function BetSlipInner() {
  const router = useRouter();
  const { items, open, setOpen, remove, clear, setOdds, replace, view, setView } = useSlip();
  const [hub, setHub] = useState<"hub" | "pins" | "recent">("hub");
  const [rec, setRec] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [pins, setPins] = useState<string[]>([]);
  useEffect(() => { if (open) { setRecent(readList(LS_RECENT)); setPins(readList(LS_PINS)); } }, [open, view]);
  const remember = (c: string) => { const l = [c, ...readList(LS_RECENT).filter((x) => x !== c)].slice(0, 15); localStorage.setItem(LS_RECENT, JSON.stringify(l)); setRecent(l); };
  const togglePin = (c: string) => { const cur = readList(LS_PINS); const l = cur.includes(c) ? cur.filter((x) => x !== c) : [c, ...cur]; localStorage.setItem(LS_PINS, JSON.stringify(l)); setPins(l); };
  const [tab, setTab] = useState<"single" | "multiple">("single");
  const [stake, setStake] = useState("10");
  const [me, setMe] = useState<Me | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [receipt, setReceipt] = useState<Receipt>(null);
  const [also, setAlso] = useState(false);
  const [dlg, setDlg] = useState<null | "system" | "sim" | "settings" | "insure" | "gifts">(null);
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!open) return;
    setMsg("");
    fetch("/api/wallet").then((r) => r.json()).then((j) => setMe(j.ok ? { balance: j.data.balance / 100, currency: j.data.currency } : null)).catch(() => setMe(null));
  }, [open]);

  const cur = me?.currency ?? "GHS";
  const n = Number(stake);
  const lim = LIMITS[cur];
  const multi = tab === "multiple";
  const distinct = new Set(items.map((i) => i.matchId)).size === items.length;
  const count = multi ? 1 : items.length;
  const totalStake = (Number.isFinite(n) ? n : 0) * count;
  const totalOdds = useMemo(() => Math.round(items.reduce((p, i) => p * i.odds, 1) * 100) / 100, [items]);
  const potential = multi ? n * totalOdds : items.reduce((s, i) => s + n * i.odds, 0);

  const problem = !items.length ? "" : multi && items.length < 2 ? "Add another selection for a multiple bet" : multi && !distinct ? "A multiple bet can have only one selection per match" : "";
  const stakeOk = Number.isFinite(n) && n >= lim.min && n <= lim.max;
  const valid = !!items.length && !problem && stakeOk && !!me && me.balance >= totalStake;
  const sel = () => items.map((i) => ({ matchId: i.matchId, market: i.market, key: i.key, odds: i.odds }));

  async function place() {
    if (!valid || busy) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/bets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: tab, stake: n, selections: sel() }) });
      const j = await r.json();
      if (j.ok) {
        setReceipt({ kind: "placed", codes: j.data.map((b: { code: string }) => b.code) });
        setMe((m) => (m ? { ...m, balance: m.balance - totalStake } : m));
        clear();
        router.refresh();
      } else {
        if (j.error.code === "ODDS_CHANGED") setOdds(j.error.data.changed);
        setMsg(j.error.message);
      }
    } catch {
      setMsg("Network problem. Please try again.");
    }
    setBusy(false);
  }

  async function book() {
    if (!items.length || busy) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/bets/book", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ selections: sel() }) });
      const j = await r.json();
      if (j.ok) { setReceipt({ kind: "booked", codes: [j.data.code] }); remember(j.data.code); }
      else setMsg(j.error.message);
    } catch {
      setMsg("Network problem. Please try again.");
    }
    setBusy(false);
  }

  async function loadCode(c: string) {
    setMsg("");
    try {
      const j = await (await fetch(`/api/bets/verify?code=${encodeURIComponent(c.trim())}`)).json();
      if (!j.ok) return void setMsg(j.error.message);
      if (j.data.kind !== "booking") return void setMsg("That is a placed ticket, not a booking code.");
      const open_ = j.data.selections.filter((s: { open: boolean }) => s.open);
      if (!open_.length) return void setMsg("None of the matches in this code are open any more.");
      replace(open_.map((s: any) => ({ id: `${s.matchId}:${s.market}:${s.key}`, matchId: s.matchId, matchLabel: s.matchLabel, market: s.market, key: s.key, pick: s.pick, odds: s.odds })));
      remember(c.trim().toUpperCase());
      setCode("");
      setDlg(null);
      setView("slip");
    } catch {
      setMsg("Network problem. Please try again.");
    }
  }
  const load = (e: React.FormEvent) => { e.preventDefault(); void loadCode(code); };

  if (!open) return null;
  const close = () => {
    setOpen(false);
    setView("slip");
    setMsg("");
    setReceipt(null);
    setDlg(null);
  };

  return (
    <div className="slip-wrap">
      <button className="slip-back" aria-label="Dismiss bet slip" onClick={close} />
      <section className="slip" role="dialog" aria-label="Bet slip">
        <header className="slip-head">
          <div className="slip-top">
            <span className="slip-count">{items.length}</span>
            <div className="slip-mode" role="group" aria-label="Betting mode">
              <button className="on" aria-label="Real betting">REAL</button>
              <button aria-label="Simulation availability" onClick={() => setDlg("sim")}>SIM<i /></button>
            </div>
            <button className="slip-x" aria-label="Close bet slip" onClick={close}><ChevronDown size={22} /></button>
            <span className="slip-bal">{cur} {me ? fmt(me.balance) : "0.00"}</span>
          </div>
          {view !== "code" ? (
          <div className="slip-tools">
            <button aria-label="Clear all selections" onClick={clear}><Trash2 size={19} /></button>
            <button aria-label="Bet slip settings" onClick={() => setDlg("settings")}><Settings size={19} /></button>
          </div>
          ) : <div style={{ height: 10 }} />}
          {view === "code" ? (
            <div className="slip-tabs sc-hubtabs" role="tablist" aria-label="Codes">
              <button role="tab" aria-selected={hub === "hub"} className={hub === "hub" ? "on" : ""} onClick={() => setHub("hub")}><FileText size={15} /> Code Hub</button>
              <button role="tab" aria-selected={hub === "pins"} className={hub === "pins" ? "on" : ""} onClick={() => setHub("pins")}><Pin size={15} /> My Pins</button>
              <button role="tab" aria-selected={hub === "recent"} className={hub === "recent" ? "on" : ""} onClick={() => setHub("recent")}><History size={15} /> Recent Codes</button>
            </div>
          ) : (
          <div className="slip-tabs" role="tablist" aria-label="Bet types">
            <button role="tab" aria-selected={tab === "single"} className={tab === "single" ? "on" : ""} onClick={() => setTab("single")}>Single</button>
            <button role="tab" aria-selected={tab === "multiple"} className={tab === "multiple" ? "on" : ""} onClick={() => setTab("multiple")}>Multiple</button>
            <button role="tab" aria-selected={false} onClick={() => setDlg("system")}>System</button>
          </div>
          )}
        </header>

        {view === "code" ? (
          <div className="slip-body sc-code">
            {hub === "hub" && (
              <>
                <button className="sc-rec" aria-expanded={rec} onClick={() => setRec(!rec)}>
                  <span><b>Recommended Football Codes</b><small>Save the effort of building it from scratch</small></span>
                  <ChevronDown size={18} className={rec ? "up" : ""} />
                </button>
                {rec && <Link href="/sports?tab=all" onClick={close} className="sc-browse">Browse available matches</Link>}
                <form className="sc-load" onSubmit={load}>
                  <label htmlFor="sc-code">Please insert booking code <Info size={13} /></label>
                  <div>
                    <input id="sc-code" placeholder="Booking Code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" />
                    <button disabled={!code.trim()}>Load</button>
                  </div>
                </form>
              </>
            )}
            {hub !== "hub" && (
              <div className="sc-list">
                {(hub === "pins" ? pins : recent).length === 0 && <p className="slip-empty">{hub === "pins" ? "No pinned codes yet. Pin a code from Recent Codes to keep it here." : "No recent codes yet. Codes you load or book appear here."}</p>}
                {(hub === "pins" ? pins : recent).map((c) => (
                  <div key={c} className="sc-item">
                    <b>{c}</b>
                    <button aria-label={pins.includes(c) ? "Unpin" : "Pin"} className={pins.includes(c) ? "on" : ""} onClick={() => togglePin(c)}><Pin size={16} /></button>
                    <button className="sc-go" onClick={() => void loadCode(c)}>Load</button>
                  </div>
                ))}
              </div>
            )}
            {msg && <p className="slip-err" role="alert">{msg}</p>}
            {items.length > 0 && <button className="sc-back" onClick={() => setView("slip")}>Back to bet slip ({items.length})</button>}
          </div>
        ) : (
        <>

        {receipt ? (
          <div className="slip-done">
            <Bookmark size={40} />
            <h3>{receipt.kind === "placed" ? "Bet placed" : "Slip booked"}</h3>
            {receipt.codes.map((c) => <b key={c} className="code">{c}</b>)}
            <p>{receipt.kind === "placed" ? "Keep your ticket code to check the bet any time." : "Share this booking code. It stays valid for 30 days."}</p>
            {receipt.kind === "placed" ? <Link href="/open-bets" onClick={close} className="slip-link">View open bets</Link> : <button className="slip-link" onClick={() => setReceipt(null)}>Back to slip</button>}
          </div>
        ) : (
          <>
            <div className="slip-body">
              {items.length === 0 && <p className="slip-empty">Your slip is empty. Tap any odds to add a selection.</p>}
              {items.map((i) => (
                <div key={i.id} className="slip-sel">
                  <button aria-label={`Remove ${i.pick}`} onClick={() => remove(i.id)}><X size={20} strokeWidth={1.6} /></button>
                  <div>
                    <b><CircleDot size={15} />{i.pick}</b>
                    <p>{i.matchLabel}</p>
                    <small>{i.market}</small>
                  </div>
                  <strong>{i.odds.toFixed(2)}</strong>
                </div>
              ))}
              {items.length > 0 && (
                <>
                  <button className="slip-also" aria-expanded={also} onClick={() => setAlso(!also)}>
                    <Bookmark size={15} fill="currentColor" /><span>People also bet on…</span><ChevronDown size={15} className={also ? "up" : ""} />
                  </button>
                  {also && <Link href="/sports?tab=all" onClick={close} className="slip-pop">Popular football matches <ChevronRight size={14} /></Link>}
                  {(problem || items.length === 1) && <p className="slip-hint">{problem || "Add another selection for a multiple bet"}</p>}

                  <div className="slip-stake">
                    <label htmlFor="slip-stake">Total Stake{!multi && items.length > 1 ? ` (${items.length} × ${stake || 0})` : ""}</label>
                    <span className="cur">{cur}</span>
                    <input id="slip-stake" inputMode="decimal" value={stake} onChange={(e) => setStake(e.target.value.replace(/[^\d.]/g, ""))} aria-label={`Stake (${cur})`} />
                  </div>
                  {me === null ? <Link href="/login" className="slip-signin" onClick={close}>Sign in <ChevronRight size={14} /></Link> : <p className="slip-lim">Min {cur} {lim.min} · Max {cur} {lim.max.toLocaleString()}</p>}
                  {me && me.balance < totalStake && n > 0 && <p className="slip-err">Your balance is too low. <Link href="/deposit" onClick={close}>Deposit</Link></p>}

                  <div className="slip-insure"><span>Insure <Info size={13} /></span></div>
                  <div className="slip-ins-row">
                    {["Flexi", "1UP", "EarlyGoals"].map((x) => <label key={x}><input type="checkbox" disabled /> {x}</label>)}
                    <button onClick={() => setDlg("insure")}>More <ChevronDown size={13} /></button>
                  </div>

                  <dl className="slip-sum">
                    <div><dt>Total Odds</dt><dd>{multi || items.length === 1 ? totalOdds.toFixed(2) : "—"}</dd></div>
                    <div><dt>Max Bonus</dt><dd>0.00</dd></div>
                    <div className="win"><dt>Potential Win</dt><dd>{fmt(potential || 0)}</dd></div>
                  </dl>
                  <button className="slip-gift" onClick={() => setDlg("gifts")}><Gift size={15} /> Use Gifts x0 <ChevronRight size={14} /></button>

                </>
              )}
              {msg && <p className="slip-err" role="alert">{msg}</p>}
            </div>
            <footer className="slip-foot">
              <button className="book" disabled={!items.length || busy} onClick={book}>Book Bet</button>
              <button className="place" disabled={!valid || busy} onClick={place}>{busy ? "Please wait…" : "Place Bet"}</button>
            </footer>
          </>
        )}
        </>
        )}

        {dlg === "sim" && <Dialog title="Simulation" onClose={() => setDlg(null)}><p>Simulation is not available for this bet. Your stake and potential return are unchanged.</p><button className="dlg-btn" onClick={() => setDlg(null)}>Close</button></Dialog>}
        {dlg === "system" && <Dialog title="System" onClose={() => setDlg(null)}><p>System is not available for this bet. Your stake and potential return are unchanged.</p><button className="dlg-btn" onClick={() => setDlg(null)}>Close</button></Dialog>}
        {dlg === "insure" && <Dialog title="Insure" onClose={() => setDlg(null)}><p>Bet insurance (Flexi, 1UP, EarlyGoals) is not available on BetVexa yet. Your stake and potential return are unchanged.</p><button className="dlg-btn" onClick={() => setDlg(null)}>Close</button></Dialog>}
        {dlg === "gifts" && <Dialog title="Gifts" onClose={() => setDlg(null)}><p>You have no gifts to use right now.</p><button className="dlg-btn" onClick={() => setDlg(null)}>Close</button></Dialog>}
        {dlg === "settings" && (
          <Dialog title="Bet slip settings" onClose={() => setDlg(null)}>
            <p className="dlg-sub">Booking code</p>
            <p className="dlg-sub2">Load a saved bet</p>
            <form className="dlg-load" onSubmit={load}>
              <input placeholder="Booking Code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Booking Code" />
              <button>Load</button>
            </form>
            {msg && <p className="slip-err" style={{ padding: "6px 0 0" }}>{msg}</p>}
            <Link href="/responsible-gaming" className="dlg-btn" onClick={close}>Responsible betting</Link>
          </Dialog>
        )}
      </section>
    </div>
  );
}
