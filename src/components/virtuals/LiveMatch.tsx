"use client";

import { useEffect, useRef, useState } from "react";
import { sfx } from "./sfx";

const slug = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, "-");
const NATIONS = new Set(["brazil", "france", "argentina", "england", "spain", "germany", "portugal", "netherlands", "italy", "belgium", "croatia", "uruguay", "morocco", "senegal", "japan", "mexico", "usa", "nigeria", "ghana", "egypt", "poland", "sweden", "turkey", "cameroon", "algeria", "ivory-coast", "tunisia", "mali", "south-africa", "dr-congo", "burkina-faso", "cape-verde", "guinea", "zambia"]);

/**
 * Team logo. National teams show their flag; the made-up club and basketball sides get a shield crest whose
 * colours come from the name, so a team always looks the same.
 */
export function TeamBadge({ name, size = 30 }: { name: string; size?: number }) {
  const key = slug(name);
  if (NATIONS.has(key))
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="vg-flag" src={`/flags/${key}.png`} alt="" width={size} height={size} style={{ width: size, height: size }} />;
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  const words = name.split(" ");
  const ini = (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
  const id = `sh${h}`;
  return (
    <svg className="vg-shield" width={size} height={size * 1.12} viewBox="0 0 32 36" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`oklch(.62 .17 ${hue})`} /><stop offset="1" stopColor={`oklch(.36 .13 ${(hue + 40) % 360})`} /></linearGradient>
      </defs>
      <path d="M16 1.5 29.5 5v12.5c0 8-6 14.2-13.5 17C8.5 31.7 2.5 25.5 2.5 17.5V5z" fill={`url(#${id})`} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 1.5V34.5" stroke="rgba(255,255,255,.28)" strokeWidth="5" />
      <text x="16" y="21" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff" style={{ paintOrder: "stroke" }} stroke="rgba(0,0,0,.35)" strokeWidth="1.5">{ini}</text>
    </svg>
  );
}

type Goal = { t: number; s: 0 | 1 };

/** Where the ball is on the pitch (0..1 across, 0..1 down) at match progress f. Drives only the picture; the result is fixed on the server. */
function ballAt(f: number, goals: Goal[], seed: number): [number, number] {
  if (f >= 1) return [0.5, 0.5];
  const last = [...goals].reverse().find((g) => g.t <= f);
  if (last && f - last.t < 0.02) return [0.5, 0.5]; // restart from the centre spot
  const next = goals.find((g) => g.t > f);
  if (next && next.t - f < 0.035) return [next.s === 0 ? 0.92 : 0.08, 0.42 + 0.16 * Math.sin(f * 211 + seed)];
  const x = 0.5 + 0.3 * Math.sin(f * 37 + seed) * Math.cos(f * 11 + seed / 2);
  const y = 0.5 + 0.3 * Math.sin(f * 53 + seed * 2);
  return [Math.min(0.88, Math.max(0.12, x)), Math.min(0.85, Math.max(0.15, y))];
}

export function LiveMatch({ home, away, goals, f, h, a, status, going }: { home: string; away: string; goals: Goal[]; f: number; h: number; a: number; status: string; going: boolean }) {
  const prev = useRef<[number, number]>([h, a]);
  const [flash, setFlash] = useState<{ team: string; key: number } | null>(null);

  useEffect(() => {
    const [ph, pa] = prev.current;
    prev.current = [h, a];
    if (h > ph || a > pa) {
      setFlash({ team: h > ph ? home : away, key: Date.now() });
      sfx.goal();
      const t = setTimeout(() => setFlash(null), 2600);
      return () => clearTimeout(t);
    }
  }, [h, a, home, away]);

  const seed = (home.length * 7 + away.length * 13) % 17;
  const [bx, by] = ballAt(f, goals, seed);

  return (
    <div className={`vg-lm${going ? " on" : ""}${flash ? " goal" : ""}`}>
      <div className="vg-lm-top">
        <div className="vg-lm-team"><TeamBadge name={home} /><span>{home}</span></div>
        <div className="vg-lm-mid">
          <em className={`vg-st${going ? "" : " ft"}`}>{going && <i className="vg-dot" />}{status}</em>
          <div className="vg-lm-score"><span key={`h${h}`} className="vg-sc">{h}</span><i>-</i><span key={`a${a}`} className="vg-sc">{a}</span></div>
        </div>
        <div className="vg-lm-team r"><TeamBadge name={away} /><span>{away}</span></div>
      </div>
      <div className="vg-pitch" aria-hidden>
        <i className="vg-pl" /><i className="vg-pc" /><i className="vg-pb l" /><i className="vg-pb r" />
        <i className="vg-ball" style={{ left: `${bx * 100}%`, top: `${by * 100}%` }} />
        {flash && <div key={flash.key} className="vg-goal"><b>GOAL!</b><span>{flash.team}</span></div>}
      </div>
    </div>
  );
}
