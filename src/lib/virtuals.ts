import { Coins, Dices, Dog, Basketball, RotateCw, Trophy, type LucideIcon } from "lucide-react";

/**
 * Virtual games shown on /virtual. Colours are the same virtual palette BetNexa uses (see the .vt CSS block).
 * `launch` for each game lives in components/virtuals/VirtualsLobby.tsx: connect a real virtual-sports
 * provider (or your own engine) there and these cards start working.
 */
export type VirtualGame = {
  slug: string;
  title: string;
  badge: "NEW" | "POPULAR" | "SCHEDULED" | "INSTANT";
  from: Hue;
  to: Hue;
  icon: LucideIcon;
};

export type Hue = "blue" | "green" | "red" | "plum" | "purple" | "amber" | "teal";

export const HUE: Record<Hue, string> = {
  blue: "oklch(.42 .17 260)",
  green: "oklch(.48 .15 150)",
  red: "oklch(.42 .16 25)",
  plum: "oklch(.35 .13 350)",
  purple: "oklch(.38 .2 295)",
  amber: "oklch(.55 .14 70)",
  teal: "oklch(.45 .09 200)",
};

export const VIRTUALS: VirtualGame[] = [
  { slug: "instant-world-cup", title: "Instant World Cup", badge: "NEW", from: "blue", to: "green", icon: Trophy },
  { slug: "instant-football", title: "Instant Football", badge: "POPULAR", from: "red", to: "plum", icon: Trophy },
  { slug: "scheduled-football", title: "Scheduled Football", badge: "NEW", from: "purple", to: "red", icon: Trophy },
  { slug: "vfootball", title: "vFootball", badge: "SCHEDULED", from: "purple", to: "blue", icon: Trophy },
  { slug: "instant-african-cup", title: "Instant African Cup", badge: "NEW", from: "red", to: "amber", icon: Trophy },
  { slug: "instant-basketball", title: "Instant Basketball", badge: "INSTANT", from: "amber", to: "plum", icon: Basketball },
  { slug: "instant-dog-racing", title: "Instant Dog Racing", badge: "NEW", from: "blue", to: "teal", icon: Dog },
  { slug: "instant-virtuals", title: "Instant Virtuals", badge: "INSTANT", from: "amber", to: "green", icon: Trophy },
  { slug: "lucky-numbers", title: "Lucky Numbers", badge: "NEW", from: "red", to: "amber", icon: Dices },
  { slug: "jackpot", title: "Jackpot", badge: "POPULAR", from: "blue", to: "purple", icon: Coins },
  { slug: "spin-da-bottle", title: "Spin Da' Bottle", badge: "NEW", from: "green", to: "amber", icon: RotateCw },
];

export const bySlug = (s: string) => VIRTUALS.find((g) => g.slug === s)!;

/** The "PLAY NOW" slides. */
export const SLIDES: { title: string; cta: string; from: Hue; to: Hue }[] = [
  { title: "WORLD CUP\nEVERY MINUTE", cta: "PLAY WORLD CUP", from: "blue", to: "green" },
  { title: "PICK YOUR NATION\nPLAY YOUR PASSION", cta: "PLAY AFRICAN CUP", from: "green", to: "amber" },
  { title: "HOOPS ON\nDEMAND", cta: "PLAY BASKETBALL", from: "amber", to: "plum" },
  { title: "FOOTBALL\nNON-STOP", cta: "PLAY INSTANT FOOTBALL", from: "red", to: "plum" },
];

/** Quick-pick tiles under the banner. */
export const TILES = ["lucky-numbers", "jackpot", "spin-da-bottle"];
