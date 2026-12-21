"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Selection = {
  id: string; // `${matchId}:${market}:${key}`
  matchId: string;
  matchLabel: string;
  market: string;
  key: string;
  pick: string;
  odds: number;
};

type SlipState = {
  items: Selection[];
  open: boolean;
  /** "code" shows the Load Code panel (Code Hub, My Pins, Recent Codes) instead of the selections. */
  view: "slip" | "code";
  openCode: () => void;
  setView: (v: "slip" | "code") => void;
  toggle: (s: Selection) => void;
  remove: (id: string) => void;
  clear: () => void;
  setOpen: (v: boolean) => void;
  setOdds: (changes: { id: string; odds: number }[]) => void;
  replace: (items: Selection[]) => void;
};

export const useSlip = create<SlipState>()(
  persist(
    (set, get) => ({
      items: [],
      open: false,
      view: "slip",
      openCode: () => set({ open: true, view: "code" }),
      setView: (v) => set({ view: v }),
      toggle: (s) => {
        const has = get().items.find((i) => i.id === s.id);
        if (has) return set({ items: get().items.filter((i) => i.id !== s.id) });
        // one pick per market per match
        const keep = get().items.filter((i) => !(i.matchId === s.matchId && i.market === s.market));
        set({ items: [...keep, s] });
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
      clear: () => set({ items: [] }),
      setOpen: (v) => set({ open: v }),
      setOdds: (changes) => set({ items: get().items.map((i) => ({ ...i, odds: changes.find((c) => c.id === i.id)?.odds ?? i.odds })) }),
      replace: (items) => set({ items }),
    }),
    { name: "vx-slip", partialize: (s) => ({ items: s.items }) },
  ),
);
