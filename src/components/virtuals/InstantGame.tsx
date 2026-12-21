"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { fmt, useBalance } from "./useWallet";
import { SoundToggle } from "./SoundToggle";
import { sfx } from "./sfx";

type Info = { slug: string; title: string; kind: string; blurb: string };
type Result = { outcome: Record<string, number | number[] | string>; payout: number };

const REDS = [1, 3, 5, 7];
const isRed = (n: number) => REDS.includes(n);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SYM = ["7", "🍒", "⭐", "💎", "🔔", "🍀"];
const reelsFor = (m: number): string[] =>
  m >= 1000 ? ["7", "7", "7"] : m >= 100 ? ["💎", "💎", "💎"] : m >= 10 ? ["⭐", "⭐", "⭐"] : m >= 3 ? ["🔔", "🔔", "🔔"] : m >= 2 ? ["🍒", "🍒", "🍒"] : m >= 1.5 ? ["🍒", "🍒", "7"] : m > 0 ? ["🔔", "🔔", "⭐"] : ["🍀", "💎", "🔔"];

const pt = (r: number, deg: number): [number, number] => [110 + r * Math.sin((deg * Math.PI) / 180), 110 - r * Math.cos((deg * Math.PI) / 180)];
const sector = (i: number) => {
  const [x0, y0] = pt(104, (i - 1) * 45 - 22.5);
  const [x1, y1] = pt(104, (i - 1) * 45 + 22.5);
  return `M110 110 L${x0} ${y0} A104 104 0 0 1 ${x1} ${y1} Z`;
};

function Burst() {
  return (
    <div className="vg-burst" aria-hidden>
      {Array.from({ length: 22 }, (_, i) => (
        <i key={i} style={{ ["--a" as string]: `${(i / 22) * 360 + (i % 3) * 9}deg`, ["--d" as string]: `${70 + (i % 5) * 18}px`, background: ["#ffd34d", "#3ddc84", "#ff6b6b", "#5aa9ff", "#fff"][i % 5], animationDelay: `${(i % 4) * 40}ms` }} />
      ))}
    </div>
  );
}

export function InstantGame({ game, loggedIn, currency, spin, jackpot, rtp }: { game: Info; loggedIn: boolean; currency: string; spin: { slot: number; colour: number }; jackpot: { mult: number; p: number }[]; rtp: number }) {
  const router = useRouter();
  const { refresh } = useBalance(loggedIn);
  const [stake, setStake] = useState("");
  const [picks, setPicks] = useState<number[]>([]);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels] = useState<string[]>(["7", "💎", "⭐"]);
  const [hist, setHist] = useState<number[]>([]);
  const [dropKey, setDropKey] = useState(0);

  useEffect(() => { if (!err) return; const t = setTimeout(() => setErr(""), 4000); return () => clearTimeout(t); }, [err]);

  const ready = game.kind === "lucky" ? picks.length > 0 : game.kind === "spin" ? !!pick : true;
  const luckyOdds = picks.length ? Math.floor(0.94 * 20 / picks.length * 100) / 100 : 0;

  async function play() {
    if (!loggedIn) return router.push("/login");
    setBusy(true); setRes(null); setErr("");
    const r = await fetch("/api/virtuals/play", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: game.slug, stake: Number(stake), picks, pick }) }).then((x) => x.json()).catch(() => null);
    if (!r?.ok) { setBusy(false); setErr(r?.error?.message ?? "Could not play. Please try again."); return; }
    const out = r.data.outcome as Result["outcome"];

    // The server has already decided. Everything below only plays the picture.
    if (game.kind === "lucky") {
      const iv = setInterval(() => { setTick((t) => t + 1); sfx.tick(); }, 90);
      await sleep(1800); clearInterval(iv);
      setHist((h) => [Number(out.ball), ...h].slice(0, 10));
      setDropKey(Date.now());
    } else if (game.kind === "spin") {
      const slot = Number(out.slot);
      const delta = ((((-(slot - 1) * 45 - rot) % 360) + 360) % 360) + 360 * 5;
      setSpinning(true); setRot((x) => x + delta);
      const iv = setInterval(() => sfx.tick(), 140);
      await sleep(3300); clearInterval(iv);
      setSpinning(false);
      setHist((h) => [slot, ...h].slice(0, 10));
    } else {
      const fin = reelsFor(Number(out.mult));
      const t0 = Date.now();
      const iv = setInterval(() => {
        const e = Date.now() - t0;
        setReels(fin.map((f, i) => (e > 900 + i * 600 ? f : SYM[Math.floor(Math.random() * SYM.length)])));
        sfx.tick();
      }, 90);
      await sleep(2500); clearInterval(iv);
      setReels(fin);
    }

    setRes({ outcome: out, payout: r.data.payout });
    setBusy(false);
    r.data.payout > 0 ? sfx.win() : sfx.lose();
    void refresh();
    router.refresh();
  }

  const o = res?.outcome;
  const win = !!res && res.payout > 0;
  const ballShown = busy ? (tick % 20) + 1 : o ? Number(o.ball) : null;

  return (
    <div className="vg">
      <div className="vg-in">
        <div className="vg-top">
          <Link href="/virtual" className="vg-back" aria-label="Back to Virtuals"><ChevronLeft size={22} /></Link>
          <h1>{game.title}</h1>
          <SoundToggle />
        </div>
        <p className="vg-sub">{game.blurb}</p>

        {game.kind === "lucky" && (
          <>
            <div className="vg-tube">
              <div key={dropKey} className={`vg-ball${!busy && o ? " drop" : ""}${win ? " glow" : ""}`}>{ballShown ?? "?"}</div>
              {win && <Burst />}
            </div>
            {hist.length > 0 && <div className="vg-hist"><small>Last balls</small><div>{hist.map((b, i) => <span key={i} className="vg-hb">{b}</span>)}</div></div>}
            <div className="vg-nums">
              {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" disabled={busy} className={`${picks.includes(n) ? "on" : ""}${!busy && o && o.ball === n ? " hit" : ""}`}
                  onClick={() => setPicks((p) => (p.includes(n) ? p.filter((x) => x !== n) : p.length < 5 ? [...p, n] : p))}>{n}</button>
              ))}
            </div>
            <p className="vg-sub">{picks.length ? `${picks.length} picked · pays ${luckyOdds.toFixed(2)}x if your number is drawn` : "Pick 1 to 5 numbers. The fewer you pick, the more it pays."}</p>
          </>
        )}

        {game.kind === "spin" && (
          <>
            <div className="vg-wheelbox">
              <i className="vg-ptr" />
              <svg className="vg-wheel" viewBox="0 0 220 220" style={{ transform: `rotate(${rot}deg)`, transition: spinning ? "transform 3.2s cubic-bezier(.12,.6,.1,1)" : "none" }} aria-hidden>
                <circle cx="110" cy="110" r="108" fill="#111318" stroke="#ffd34d" strokeWidth="3" />
                {Array.from({ length: 8 }, (_, k) => k + 1).map((n) => {
                  const [tx, ty] = pt(74, (n - 1) * 45);
                  return (
                    <g key={n}>
                      <path d={sector(n)} fill={isRed(n) ? "oklch(.45 .17 25)" : "#1b1d22"} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
                      <text x={tx} y={ty + 6} textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" transform={`rotate(${(n - 1) * 45} ${tx} ${ty})`}>{n}</text>
                    </g>
                  );
                })}
                <circle cx="110" cy="110" r="16" fill="#ffd34d" stroke="#fff" strokeWidth="2" />
              </svg>
              {win && !busy && <Burst />}
            </div>
            {hist.length > 0 && <div className="vg-hist"><small>Last slots</small><div>{hist.map((b, i) => <span key={i} className={`vg-hb ${isRed(b) ? "r" : "k"}`}>{b}</span>)}</div></div>}
            <div className="vg-slots">
              {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" disabled={busy} className={`${isRed(n) ? "red" : "blk"}${pick === `S${n}` ? " on" : ""}${!busy && o && o.slot === n ? " hit" : ""}`} onClick={() => setPick(`S${n}`)}>{n}<small>{spin.slot.toFixed(2)}x</small></button>
              ))}
            </div>
            <div className="vg-cols">
              <button type="button" disabled={busy} className={`red${pick === "RED" ? " on" : ""}`} onClick={() => setPick("RED")}>Red <small>{spin.colour.toFixed(2)}x</small></button>
              <button type="button" disabled={busy} className={`blk${pick === "BLACK" ? " on" : ""}`} onClick={() => setPick("BLACK")}>Black <small>{spin.colour.toFixed(2)}x</small></button>
            </div>
          </>
        )}

        {game.kind === "jackpot" && (
          <>
            <div className={`vg-reels${win ? " win" : ""}`}>
              {reels.map((s, i) => <div key={i} className={`vg-reel${busy ? " spin" : ""}`}>{s}</div>)}
              {win && <Burst />}
            </div>
            <div className="vg-jp-res">{busy ? "Spinning…" : o ? (Number(o.mult) ? `${o.mult}x your stake` : "No prize") : "Spin to play"}</div>
            <table className="vg-pay"><tbody>{jackpot.filter((t) => t.mult > 0).map((t) => <tr key={t.mult}><td>{t.mult}x your stake</td><td>1 in {Math.round(1 / t.p).toLocaleString()}</td></tr>)}</tbody></table>
            <p className="vg-sub">Average return to player {rtp}%.</p>
          </>
        )}

        <div className="vg-stake">
          <input inputMode="decimal" placeholder={`Stake (${currency})`} value={stake} onChange={(e) => setStake(e.target.value.replace(/[^0-9.]/g, ""))} />
          <button type="button" className="vg-go" disabled={busy || !Number(stake) || !ready} onClick={play}>{busy ? "Playing…" : loggedIn ? (game.kind === "jackpot" ? "Spin" : "Play") : "Log in to play"}</button>
        </div>

        {res && !busy && (
          <div className={`vg-res${win ? " win" : " lose"}`} role="status">
            {win ? <>You won <b>{currency} {fmt(res.payout)}</b></> : <>No win this time.</>}
          </div>
        )}
        {err && <div className="gl-toast" role="alert"><span>{err}</span></div>}
        <p className="vg-note">Every play is drawn on the server with a secure random generator, and the house margin is built into the prices.</p>
      </div>
    </div>
  );
}
