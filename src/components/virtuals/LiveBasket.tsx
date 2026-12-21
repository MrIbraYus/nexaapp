"use client";

import { useEffect, useRef, useState } from "react";
import { TeamBadge } from "./LiveMatch";
import { sfx } from "./sfx";

/** Scoreboard and half-court picture for a live basketball game. Result fixed on the server; this only draws it. */
export function LiveBasket({ home, away, f, h, a, going }: { home: string; away: string; f: number; h: number; a: number; going: boolean }) {
  const prev = useRef<[number, number]>([h, a]);
  const [pop, setPop] = useState<{ side: 0 | 1; n: number; key: number } | null>(null);

  useEffect(() => {
    const [ph, pa] = prev.current;
    prev.current = [h, a];
    if (h > ph || a > pa) {
      sfx.tick();
      setPop({ side: h > ph ? 0 : 1, n: h > ph ? h - ph : a - pa, key: Date.now() });
      const t = setTimeout(() => setPop(null), 1800);
      return () => clearTimeout(t);
    }
  }, [h, a]);

  const el = Math.min(48, f * 48);
  const q = Math.min(4, Math.floor(el / 12) + 1);
  const left = f >= 1 ? 0 : Math.max(0, 12 - (el - (q - 1) * 12)) * 60;
  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(Math.floor(left % 60)).padStart(2, "0")}`;
  const seed = (home.length * 5 + away.length * 3) % 11;
  const bx = f >= 1 ? 0.5 : 0.5 + 0.36 * Math.sin(f * 150 + seed);
  const by = 0.5 + 0.3 * Math.sin(f * 97 + seed * 2);

  return (
    <div className={`vg-lm vg-bk${going ? " on" : ""}${pop ? " goal" : ""}`}>
      <div className="vg-lm-top">
        <div className="vg-lm-team"><TeamBadge name={home} /><span>{home}</span></div>
        <div className="vg-lm-mid">
          <em className={`vg-st${going ? "" : " ft"}`}>{going && <i className="vg-dot" />}{f >= 1 ? "FT" : `Q${q} · ${clock}`}</em>
          <div className="vg-lm-score">
            <span className="vg-sc vg-pts">{h}{pop?.side === 0 && <u key={pop.key}>+{pop.n}</u>}</span>
            <i>-</i>
            <span className="vg-sc vg-pts">{a}{pop?.side === 1 && <u key={pop.key}>+{pop.n}</u>}</span>
          </div>
        </div>
        <div className="vg-lm-team r"><TeamBadge name={away} /><span>{away}</span></div>
      </div>
      <div className="vg-court" aria-hidden>
        <i className="vg-cl" /><i className="vg-cc" />
        <i className="vg-key l" /><i className="vg-key r" />
        <i className="vg-hoop l" /><i className="vg-hoop r" />
        <i className="vg-bball" style={{ left: `${bx * 100}%`, top: `${by * 100}%` }} />
      </div>
    </div>
  );
}
