"use client";

import { useEffect, useRef, useState } from "react";
import { KIND_LABEL, type Game } from "@/lib/games";

/**
 * Games launch from a casino provider. Until one is connected in `launchGame`,
 * opening a game shows a notice, like BetNexa does when its provider is down.
 */
async function launchGame(): Promise<{ ok: boolean; message?: string }> {
  return { ok: false, message: "The casino provider could not start this game. Please try again shortly." };
}

export function GameCard({ game, onNotice }: { game: Game; onNotice: (m: string) => void }) {
  const [ok, setOk] = useState(true);
  const [busy, setBusy] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // The image may have failed before hydration, so check once mounted.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setOk(false);
  }, []);
  async function open() {
    setBusy(true);
    const r = await launchGame();
    setBusy(false);
    if (!r.ok) onNotice(r.message ?? "The casino provider could not start this game. Please try again shortly.");
  }
  return (
    <button type="button" className="gc" disabled={busy} onClick={open} style={{ background: `linear-gradient(160deg, ${game.from}, ${game.to})` }}>
      {ok ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={game.image} alt={game.title} loading="lazy" onError={() => setOk(false)} />
      ) : (
        <span className="gc-fallback">{game.title}</span>
      )}
      <span className="gc-meta">
        <small>{KIND_LABEL[game.kind]}</small>
        <b>{game.title}</b>
      </span>
    </button>
  );
}
