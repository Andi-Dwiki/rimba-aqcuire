/**
 * The seven corporations of Saxon City, plus the four spare banners that ship
 * in the box (11 banners / 7 headquarters buildings).
 *
 * Industry labels and taglines are translated — see `corporations.<id>` in
 * /messages. Only the corporation names live here, as proper nouns.
 *
 * Tier 1 = cheapest price column on the info card, Tier 3 = most expensive.
 * Bolt sits in tier 3 so the rulebook's worked example (Bolt, 5 tiles ->
 * 700 / 7000 / 5000 / 3500) matches this data exactly.
 */

export type CorpId =
  | "weave"
  | "etch"
  | "spark"
  | "fern"
  | "nest"
  | "bolt"
  | "roam";

export type Tier = 1 | 2 | 3;

export interface Corporation {
  id: CorpId;
  /** Proper noun — never translated. */
  name: string;
  tier: Tier;
  /** Banner colour, used for tiles, chips and headquarters buildings. */
  color: string;
  /** Ink that stays readable on top of `color`. */
  ink: string;
  /** Stock cards per corporation in the stock market tray. */
  stockSupply: number;
}

export const STOCK_SUPPLY = 25;
export const SAFE_SIZE = 10;
export const GAME_END_SIZE = 38;
export const MAX_STOCK_PURCHASE = 3;
export const STARTING_MONEY = 6000;
export const HAND_SIZE = 6;

export const CORPORATIONS: Corporation[] = [
  {
    id: "weave",
    name: "Weave",
    tier: 1,
    color: "#C43E8E",
    ink: "#FFFFFF",
    stockSupply: STOCK_SUPPLY,
  },
  {
    id: "etch",
    name: "Etch",
    tier: 1,
    color: "#2C8FC9",
    ink: "#FFFFFF",
    stockSupply: STOCK_SUPPLY,
  },
  {
    id: "spark",
    name: "Spark",
    tier: 2,
    color: "#7A5BD1",
    ink: "#FFFFFF",
    stockSupply: STOCK_SUPPLY,
  },
  {
    id: "fern",
    name: "Fern",
    tier: 2,
    color: "#2E9A63",
    ink: "#FFFFFF",
    stockSupply: STOCK_SUPPLY,
  },
  {
    id: "nest",
    name: "Nest",
    tier: 2,
    color: "#D8622F",
    ink: "#FFFFFF",
    stockSupply: STOCK_SUPPLY,
  },
  {
    id: "bolt",
    name: "Bolt",
    tier: 3,
    color: "#E0A62B",
    ink: "#33260A",
    stockSupply: STOCK_SUPPLY,
  },
  {
    id: "roam",
    name: "Roam",
    tier: 3,
    color: "#3550B8",
    ink: "#FFFFFF",
    stockSupply: STOCK_SUPPLY,
  },
];

/** Spare banners from the runner — swap them onto a headquarters building. */
export const SPARE_BANNERS = [
  { name: "Loom", color: "#9A3D6E" },
  { name: "Vista", color: "#2A6FA8" },
  { name: "Muse", color: "#5C4BB0" },
  { name: "Harvest", color: "#6E8F2C" },
];

const BY_ID = new Map(CORPORATIONS.map((c) => [c.id, c]));

export function corp(id: CorpId): Corporation {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown corporation: ${id}`);
  return found;
}

