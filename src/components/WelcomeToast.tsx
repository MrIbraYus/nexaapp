"use client";
import { useEffect, useState } from "react";

/** The "Signed in / Welcome back, <name>" notice shown once, right after a login. */
export function WelcomeToast() {
  const [name, setName] = useState<string | null>(null);
  const [out, setOut] = useState(false);
  useEffect(() => {
    let n: string | null = null;
    try {
      n = sessionStorage.getItem("vx-welcome"); // removed once it has been shown (React may run this effect twice in development)
    } catch { /* ignore */ }
    if (n === null) return;
    const t1 = setTimeout(() => { setName(n); try { sessionStorage.removeItem("vx-welcome"); } catch { /* ignore */ } }, 0);
    const t2 = setTimeout(() => setOut(true), 4200);
    const t3 = setTimeout(() => setName(null), 4700);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);
  if (name === null) return null;
  return (
    <div className={`wt ${out ? "out" : ""}`} role="status" aria-live="polite" onClick={() => setName(null)}>
      <div className="wt-top"><i>B</i><span>BetVexa</span><em>now</em></div>
      <div className="wt-body">
        <span className="wt-av">{(name.trim()[0] ?? "B").toUpperCase()}</span>
        <div><b>Signed in</b><p>{name.trim() ? `Welcome back, ${name.trim()}.` : "Welcome back."}</p></div>
      </div>
    </div>
  );
}
