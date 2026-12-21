export type GameKind = "slots" | "instant" | "crash";

export type Game = {
  slug: string;
  title: string;
  kind: GameKind;
  tagline?: string;
  /** Card artwork. Drop the file in public/images/games/ with this name. */
  image: string;
  /** Fallback tile colours while the artwork is missing. */
  from: string;
  to: string;
  popular?: boolean;
};

const g = (slug: string, title: string, kind: GameKind, from: string, to: string, tagline?: string, popular?: boolean): Game =>
  ({ slug, title, kind, tagline, from, to, popular, image: `/images/games/${slug}.webp` });

export const GAMES: Game[] = [
  g("goal-jet", "Goal Jet", "crash", "#2a2208", "#0b0b0b", undefined, true),
  g("spin-da-bottle", "Spin da' Bottle", "instant", "#0f6b2e", "#0b0b0b", undefined, true),
  g("nova-drop", "Nova Drop", "instant", "#10264a", "#071022", undefined, true),
  g("mines", "Mines", "instant", "#16301d", "#0a0f0c", undefined, true),
  g("big-top-coins", "Big Top Coins", "slots", "#2b3a9a", "#141a4d", "Hold & Win · Jackpots to 1000x"),
  g("chilli-sevens", "Chilli Sevens", "slots", "#a1121c", "#4a070d", "8 Chillies · Crystal Jackpots"),
  g("dice", "Dice", "instant", "#0d3b25", "#07140d"),
  g("gem-rush", "Gem Rush", "instant", "#5a3a1a", "#1f1308", "Instant Bonus · Up to 150x"),
  g("lucky-wheel", "Lucky Wheel", "instant", "#2a2a2e", "#0c0c0d", "16 Prizes · Up to 150x"),
  g("magic-ball", "Magic Ball", "instant", "#0e4a1f", "#06150a", "Find the ball, double the thrill"),
  g("prism-sevens", "Prism Sevens", "slots", "#c2410c", "#5a1706", "Jackpots to 1000x · Free Spins"),
  g("prize-drum", "Prize Drum", "slots", "#5b1f6e", "#26093a", "Free Spins · Up to 40x"),
  g("twin-wheels", "Twin Wheels", "instant", "#0f4a2e", "#06180f", "Match · Wilds · Up to 54x"),
  g("under-over-7", "Under Over 7", "instant", "#0a2e22", "#050f0b"),
];

export const KIND_LABEL: Record<GameKind, string> = { slots: "SLOTS", instant: "INSTANT", crash: "CRASH" };

