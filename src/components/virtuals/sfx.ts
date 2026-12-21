"use client";

/** Tiny sound effects made with the browser's audio API (no files). The mute choice is remembered. */
let ctx: AudioContext | null = null;
export const isMuted = () => typeof localStorage !== "undefined" && localStorage.getItem("vx-mute") === "1";
export const setMuted = (m: boolean) => localStorage.setItem("vx-mute", m ? "1" : "0");

function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.06, delay = 0) {
  if (isMuted() || typeof window === "undefined") return;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur);
  } catch { /* audio not available */ }
}

export const sfx = {
  tick: () => tone(900, 0.04, "square", 0.025),
  place: () => { tone(520, 0.1, "triangle"); tone(780, 0.14, "triangle", 0.06, 0.09); },
  goal: () => { tone(440, 0.18, "sawtooth", 0.05); tone(660, 0.18, "sawtooth", 0.05, 0.16); tone(880, 0.34, "sawtooth", 0.05, 0.32); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, "triangle", 0.07, i * 0.11)),
  lose: () => { tone(300, 0.2, "sine", 0.05); tone(220, 0.32, "sine", 0.05, 0.16); },
};
