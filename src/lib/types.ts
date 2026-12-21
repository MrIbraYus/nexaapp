export type Match = {
  id: string;
  /** Defaults to football when missing */
  sport?: "football" | "basketball" | "volleyball";
  /** Basketball: expected combined points, from the teams' season averages */
  total?: number;
  league: string;
  leagueShort: string;
  home: string;
  away: string;
  homeShort: string;
  awayShort: string;
  /** Crest image URLs from the feed (served through /api/teams/logo) */
  homeCrest?: string;
  awayCrest?: string;
  leagueCode?: string;
  /** ISO kickoff time */
  kickoff: string;
  status: "SCHEDULED" | "LIVE" | "HT" | "FT";
  minute?: number;
  score?: { home: number; away: number };
  /** Half-time score, when the feed has it */
  ht?: { home: number; away: number };
  /** Betting is closed (set by the server when a match has started or finished) */
  closed?: boolean;
  hot?: boolean;
  bestOdds?: boolean;
  /** Team strength ratings used to derive model odds */
  ratings: { home: number; away: number };
};

export type Market = "Winner" | "Spread" | "1X2" | "O/U" | "DC" | "1st Half O/U" | "Handicap" | "Home O/U" | "Away O/U";

export type OddsCell = {
  key: string;
  /** Short label used on the home tiles ("1", "X", "Over 2.5") */
  label: string;
  /** Label used on the match page ("Home", "Draw or Away") */
  long: string;
  odds: number;
};

export type MarketDef = {
  id: string; // market id used in selections
  title: string;
  group: "Main" | "Goals" | "Half" | "Points";
  layout: "row" | "ou" | "cs";
  cells: OddsCell[];
};

export type StandingRow = { pos: number; teamId: string; team: string; short: string; crest?: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; gd: number; points: number };
export type LeagueTable = { code: string; name: string; rows: StandingRow[] };
