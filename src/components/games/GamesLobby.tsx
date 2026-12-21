"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Flame, Search } from "lucide-react";
import { GAMES, KIND_LABEL, type GameKind } from "@/lib/games";
import { GameCard } from "./GameCard";

const chips: { key: "all" | GameKind; label: string }[] = [
  { key: "all", label: "All games" },
  { key: "slots", label: KIND_LABEL.slots },
  { key: "instant", label: KIND_LABEL.instant },
  { key: "crash", label: KIND_LABEL.crash },
];

export function GamesLobby() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | GameKind>("all");
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setNotice(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 3500);
  }, []);
  const list = useMemo(
    () => GAMES.filter((x) => (kind === "all" || x.kind === kind) && x.title.toLowerCase().includes(q.trim().toLowerCase())),
    [q, kind],
  );
  const popular = GAMES.filter((x) => x.popular);
  const searching = q.trim() !== "" || kind !== "all";
  return (
    <>
      {notice && <div className="gl-toast" role="alert"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="10" fill="currentColor" /><rect x="9" y="5" width="2" height="6.5" rx="1" fill="#fff" /><circle cx="10" cy="14.2" r="1.2" fill="#fff" /></svg> <span>{notice}</span></div>}
      <label className="gl-search">
        <Search size={14} aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search games" aria-label="Search games" />
      </label>
      <div className="gl-chips" role="tablist">
        {chips.map((c) => (
          <button key={c.key} role="tab" aria-selected={kind === c.key} className={kind === c.key ? "on" : ""} onClick={() => setKind(c.key)}>
            {c.label}
          </button>
        ))}
      </div>
      {!searching && (
        <>
          <h2 className="gl-h"><Flame size={13} aria-hidden /> Popular this week</h2>
          <div className="gl-grid">{popular.map((x) => <GameCard key={x.slug} game={x} onNotice={show} />)}</div>
        </>
      )}
      <h2 className="gl-h plain">{searching ? `${list.length} game${list.length === 1 ? "" : "s"}` : "All games"}</h2>
      {list.length === 0 ? (
        <p className="empty">No games match your search.</p>
      ) : (
        <div className="gl-grid">{list.map((x) => <GameCard key={x.slug} game={x} onNotice={show} />)}</div>
      )}
    </>
  );
}
