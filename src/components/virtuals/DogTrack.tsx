"use client";

import { Dog } from "lucide-react";

/** Traditional greyhound jacket colours by trap number. */
export const JACKET: Record<number, { bg: string; fg: string }> = {
  1: { bg: "#e53935", fg: "#fff" },
  2: { bg: "#1e88e5", fg: "#fff" },
  3: { bg: "#f5f5f5", fg: "#1b1d22" },
  4: { bg: "#212121", fg: "#fff" },
  5: { bg: "#fb8c00", fg: "#fff" },
  6: { bg: "repeating-linear-gradient(90deg,#212121 0 4px,#f5f5f5 4px 8px)", fg: "#fff" },
};

export function Jacket({ n, size = 22 }: { n: number; size?: number }) {
  const j = JACKET[n] ?? JACKET[1];
  return <span className="vg-jk" style={{ width: size, height: size, background: j.bg, color: j.fg, fontSize: Math.round(size * 0.55) }}>{n}</span>;
}

export type DogInfo = { n: number; name: string };

/** Top-down greyhound track. Progress is only a picture of a result the server already fixed. */
export function DogTrack({ dogs, order, f, finished, seed = 0, twist = false }: { dogs: DogInfo[]; order: number[]; f: number; finished: boolean; seed?: number; twist?: boolean }) {
  const done = finished || f >= 1;
  const photo = !finished && f >= 0.7 && f < 0.97;
  const fin = (n: number) => 0.72 + order.indexOf(n) * 0.045;
  const podium = order.slice(0, 3).map((n) => dogs.find((d) => d.n === n)!);
  return (
    <div className="vg-dt">
      <div className="vg-dt-track">
        <i className="vg-gate" />
        {photo && <div className="vg-photo">PHOTO FINISH</div>}
        {dogs.map((d) => {
          const rank = order.indexOf(d.n);
          // each dog surges and fades on its own rhythm, so the leader changes during the race; it always ends on its finishing time
          const x = Math.min(1, f / fin(d.n));
          const ph = ((seed * 7919 + d.n * 104729) % 1000) / 160;
          const mid = Math.sin(Math.PI * x);
          // steady races: the winner runs near the front. twist races: another dog leads mid-race and the winner comes through late.
          const wob = twist
            ? (Math.sin(x * 9 + ph) * 0.03) * mid + (d.n === order[0] ? -0.17 : d.n === order[2] ? 0.13 : 0) * mid
            : (Math.sin(x * 9 + ph) * 0.025 + Math.sin(x * 17 + ph * 2) * 0.012) * mid + (d.n === order[0] ? 0.03 : 0) * mid;
          const pos = finished ? 1 : Math.max(0, Math.min(1, x + wob));
          const over = pos >= 1;
          return (
            <div key={d.n} className="vg-dl">
              <span className="vg-dl-name">{d.name}</span>
              <span className={`vg-run${over ? " end" : ""}`} style={{ left: `calc(${pos} * (100% - 4.6rem))` }}>
                <Dog size={14} strokeWidth={2.2} />
                <Jacket n={d.n} size={18} />
                {over && rank < 3 && <em className={`vg-rk r${rank + 1}`}>{rank + 1}</em>}
              </span>
            </div>
          );
        })}
        <i className="vg-fin" />
      </div>
      {done && podium.length === 3 && (
        <div className="vg-podium" aria-label="Podium">
          {[1, 0, 2].map((i) => (
            <div key={i} className={`vg-pod p${i + 1}`}>
              <Jacket n={podium[i].n} size={26} />
              <b>{podium[i].name}</b>
              <span>{["1st", "2nd", "3rd"][i]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
