export type Kind = "football" | "basketball" | "dogs" | "mix" | "lucky" | "jackpot" | "spin";
export type Pool = "world" | "africa" | "clubs";

export type VGame = {
  slug: string;
  title: string;
  kind: Kind;
  /** Round games: how long betting stays open, and how long the "live" result phase lasts (ms). */
  bettingMs?: number;
  liveMs?: number;
  events?: number; // matches / races per round
  pool?: Pool;
  blurb: string;
};

export const GAMES: VGame[] = [
  { slug: "instant-world-cup", title: "Instant World Cup", kind: "football", bettingMs: 45_000, liveMs: 15_000, events: 8, pool: "world", blurb: "National teams, a new round every minute." },
  { slug: "instant-football", title: "Instant Football", kind: "football", bettingMs: 45_000, liveMs: 15_000, events: 8, pool: "world", blurb: "Ten quick matches, a new round every minute." },
  { slug: "scheduled-football", title: "Scheduled Football", kind: "football", bettingMs: 150_000, liveMs: 30_000, events: 10, pool: "clubs", blurb: "A full matchday every three minutes." },
  { slug: "vfootball", title: "vFootball", kind: "football", bettingMs: 270_000, liveMs: 30_000, events: 10, pool: "clubs", blurb: "A full matchday every five minutes." },
  { slug: "instant-african-cup", title: "Instant African Cup", kind: "football", bettingMs: 45_000, liveMs: 15_000, events: 8, pool: "africa", blurb: "African nations, a new round every minute." },
  { slug: "instant-basketball", title: "Instant Basketball", kind: "basketball", bettingMs: 45_000, liveMs: 15_000, events: 6, blurb: "Six games, pick the winner of each." },
  { slug: "instant-dog-racing", title: "Instant Dog Racing", kind: "dogs", bettingMs: 45_000, liveMs: 15_000, blurb: "Six dogs, one winner. Back a dog to win or finish in the top three." },
  { slug: "instant-virtuals", title: "Instant Virtuals", kind: "mix", bettingMs: 45_000, liveMs: 15_000, blurb: "A football match, a basketball game and a dog race in every round." },
  { slug: "lucky-numbers", title: "Lucky Numbers", kind: "lucky", blurb: "Pick up to five numbers from 1 to 20. One ball is drawn." },
  { slug: "jackpot", title: "Jackpot", kind: "jackpot", blurb: "Spin for a prize up to 1,000 times your stake." },
  { slug: "spin-da-bottle", title: "Spin Da' Bottle", kind: "spin", blurb: "Spin the bottle and back where it lands." },
];

export const gameBySlug = (s: string) => GAMES.find((g) => g.slug === s);
export const isRound = (g: VGame) => g.kind === "football" || g.kind === "basketball" || g.kind === "dogs" || g.kind === "mix";

/** House margin on every price. Single selections pay back 94% in the long run. */
export const MARGIN = 0.06;
