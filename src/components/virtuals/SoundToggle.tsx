"use client";
import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isMuted, setMuted } from "./sfx";

export function SoundToggle() {
  const [m, setM] = useState(false);
  useEffect(() => setM(isMuted()), []);
  return (
    <button type="button" className="vg-snd" aria-label={m ? "Turn sound on" : "Turn sound off"} onClick={() => { setMuted(!m); setM(!m); }}>
      {m ? <VolumeX size={18} /> : <Volume2 size={18} />}
    </button>
  );
}
