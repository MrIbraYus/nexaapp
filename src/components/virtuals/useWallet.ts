"use client";
import { useCallback, useEffect, useState } from "react";

/** Live balance (minor units) for the signed-in user. */
export function useBalance(loggedIn: boolean) {
  const [bal, setBal] = useState<number | null>(null);
  const refresh = useCallback(async () => {
    if (!loggedIn) return;
    const r = await fetch("/api/wallet", { cache: "no-store" }).then((x) => x.json()).catch(() => null);
    if (r?.ok) {
      setBal(r.data.balance);
      window.dispatchEvent(new CustomEvent("vx-balance", { detail: r.data.balance }));
    }
  }, [loggedIn]);
  useEffect(() => { void refresh(); }, [refresh]);
  return { bal, refresh };
}

export const fmt = (minor: number) => (minor / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
