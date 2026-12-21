"use client";
import { useState } from "react";

export function SettleForm() {
  const [v, setV] = useState({ matchId: "", home: "", away: "", htHome: "", htAway: "" });
  const [msg, setMsg] = useState("");
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setMsg("…");
    const r = await fetch("/api/admin/settle", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(v) });
    const j = await r.json();
    setMsg(j.ok ? `Settled: ${JSON.stringify(j.data)}` : j.error?.message ?? "Failed");
  }
  return (
    <form className="adm-form" onSubmit={go}>
      <input placeholder="Match ID (e.g. ol83280)" value={v.matchId} onChange={set("matchId")} required />
      <input placeholder="Home goals" inputMode="numeric" value={v.home} onChange={set("home")} required />
      <input placeholder="Away goals" inputMode="numeric" value={v.away} onChange={set("away")} required />
      <input placeholder="HT home" inputMode="numeric" value={v.htHome} onChange={set("htHome")} required />
      <input placeholder="HT away" inputMode="numeric" value={v.htAway} onChange={set("htAway")} required />
      <button type="submit">Settle match</button>
      {msg && <p>{msg}</p>}
    </form>
  );
}
