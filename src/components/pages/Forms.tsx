"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSlip } from "@/lib/slip";

async function post(url: string, body: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return (await r.json()) as { ok: boolean; error?: { message: string } };
}

export function CountryPicker({ country }: { country: "GH" | "NG" }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function pick(c: "GH" | "NG") {
    if (c === country) return;
    const j = await post("/api/auth/profile", { country: c });
    if (j.ok) router.refresh();
    else setMsg(j.error?.message ?? "Could not change country.");
  }
  const opt = (c: "GH" | "NG", name: string, cur: string) => (
    <button type="button" className={`pr-opt${country === c ? " on" : ""}`} onClick={() => pick(c)}>
      <i>{c}</i><b>{name}</b><span>{cur}</span>
    </button>
  );
  return (
    <>
      {opt("GH", "Ghana", "GHS GH₵")}
      {opt("NG", "Nigeria", "NGN ₦")}
      {msg && <p className="af-err" role="alert">{msg}</p>}
    </>
  );
}

export function ControlsForm({ c }: { c: { dob?: string; dailyLimit?: number; maxStake?: number } }) {
  const [f, setF] = useState({ dob: c.dob ?? "", dailyLimit: c.dailyLimit?.toString() ?? "", maxStake: c.maxStake?.toString() ?? "", breakDays: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <form
      className="ctl"
      onSubmit={async (e) => {
        e.preventDefault();
        const j = await post("/api/auth/controls", f);
        setErr(!j.ok);
        setMsg(j.ok ? "Controls saved." : j.error?.message ?? "Could not save.");
      }}
    >
      <label>Date of birth<input type="date" value={f.dob} onChange={set("dob")} /></label>
      <label>Daily stake limit<input inputMode="decimal" value={f.dailyLimit} onChange={set("dailyLimit")} /></label>
      <label>Maximum stake per bet<input inputMode="decimal" value={f.maxStake} onChange={set("maxStake")} /></label>
      <label>Take a break (days)<input inputMode="numeric" value={f.breakDays} onChange={set("breakDays")} /></label>
      <button className="pf-btn">Save controls</button>
      {msg && <p className={err ? "af-err" : "ctl-ok"} role="status">{msg}</p>}
    </form>
  );
}

type Verified =
  | { kind: "ticket"; bet: { code: string; status: string; stake: number; currency: string; totalOdds: number; potentialWin: number; payout?: number; selections: { pick: string; matchLabel: string; odds: number; result: string }[] } }
  | { kind: "booking"; code: string; selections: { matchId: string; matchLabel: string; market: string; key: string; pick: string; odds: number; open: boolean }[]; expires: string };

export function VerifyForm() {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [res, setRes] = useState<Verified | null>(null);
  const [busy, setBusy] = useState(false);
  const replace = useSlip((s) => s.replace);
  const setOpen = useSlip((s) => s.setOpen);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setRes(null);
    try {
      const j = await (await fetch(`/api/bets/verify?code=${encodeURIComponent(code.trim())}`)).json();
      if (j.ok) setRes(j.data);
      else setMsg(j.error.message);
    } catch {
      setMsg("Network problem. Please try again.");
    }
    setBusy(false);
  }

  return (
    <>
      <form className="ctl" onSubmit={submit}>
        <label>Betslip or ticket code<input value={code} onChange={(e) => setCode(e.target.value)} required /></label>
        <button className="pf-btn" disabled={busy}>VERIFY</button>
        {msg && <p className="af-err" role="status">{msg}</p>}
      </form>
      {res?.kind === "ticket" && (
        <div className="bc" style={{ marginTop: 14 }}>
          <header><b>Ticket {res.bet.code}</b><span className={`chip bc-${res.bet.status}`}>{res.bet.status.toUpperCase()}</span></header>
          {res.bet.selections.map((s, i) => <div key={i} className="bc-sel"><div><b>{s.pick}</b><p>{s.matchLabel}</p></div><div style={{ textAlign: "right" }}><b>{s.odds.toFixed(2)}</b><small>{s.result.toUpperCase()}</small></div></div>)}
          <dl><div><dt>Stake</dt><dd>{(res.bet.stake / 100).toFixed(2)} {res.bet.currency}</dd></div><div><dt>Total odds</dt><dd>{res.bet.totalOdds.toFixed(2)}</dd></div></dl>
        </div>
      )}
      {res?.kind === "booking" && (
        <div className="bc" style={{ marginTop: 14 }}>
          <header><b>Booking {res.code}</b><span className="chip c-pending">SAVED SLIP</span></header>
          {res.selections.map((s, i) => <div key={i} className="bc-sel"><div><b>{s.pick || "Unavailable"}</b><p>{s.matchLabel}</p></div><b>{s.open ? s.odds.toFixed(2) : "Closed"}</b></div>)}
          <button
            className="pf-btn"
            disabled={!res.selections.some((s) => s.open)}
            onClick={() => {
              replace(res.selections.filter((s) => s.open).map((s) => ({ id: `${s.matchId}:${s.market}:${s.key}`, matchId: s.matchId, matchLabel: s.matchLabel, market: s.market, key: s.key, pick: s.pick, odds: s.odds })));
              setOpen(true);
            }}
          >Add to slip</button>
        </div>
      )}
    </>
  );
}
