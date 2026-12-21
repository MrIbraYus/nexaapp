"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

async function call(url: string, body: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error?.message ?? "Failed");
}

export function UserActions({ id, disabled, self }: { id: string; disabled: boolean; self: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const run = async (fn: () => Promise<void>, ok: string) => {
    setMsg("…");
    try { await fn(); setMsg(ok); router.refresh(); } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <span className="adm-act">
      <button type="button" onClick={() => { const p = window.prompt("New password (min 8 characters). The user is signed out everywhere."); if (p) run(() => call(`/api/admin/users/${id}`, { action: "password", password: p }), "Password changed"); }}>Set password</button>
      {!self && <button type="button" onClick={() => run(() => call(`/api/admin/users/${id}`, { action: disabled ? "enable" : "disable" }), disabled ? "Enabled" : "Disabled")}>{disabled ? "Enable" : "Disable"}</button>}
      {msg && <em>{msg}</em>}
    </span>
  );
}
