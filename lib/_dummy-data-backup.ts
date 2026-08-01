/**
 * Every screen in this prototype reads from this file. Nothing here is
 * computed from a server — it is a hand-authored snapshot of a game of
 * Acquire, chosen so that the rulebook's own worked examples (Liz, Charlie,
 * Courtney and Amanda merging Bolt into Etch) can be seen on screen.
 */
import {
  block,
  toBoard,
  tiles,
  withHq,
  type BoardMap,
  type PlacedTile,
  type TileId,
} from "./board";
import { CORPORATIONS, STOCK_SUPPLY, type CorpId } from "./corporations";

/* -------------------------------------------------------------------------- */
/* Players                                                                    */
/* -------------------------------------------------------------------------- */

export type Holdings = Partial<Record<CorpId, number>>;

export interface Player {
  id: string;
  name: string;
  initials: string;
  /** Seat accent colour, unrelated to corporation banners. */
  accent: string;
  money: number;
  stocks: Holdings;
  isBanker?: boolean;
  hand?: TileId[];
}

export const PLAYERS: Player[] = [
  {
    id: "liz",
    name: "Liz",
    initials: "LZ",
    accent: "#2C8FC9",
    money: 3200,
    stocks: { weave: 2, etch: 3, bolt: 3, roam: 4 },
    isBanker: true,
    hand: ["6F", "10J", "7C", "1A", "3F", "9I"],
  },
  {
    id: "charlie",
    name: "Charlie",
    initials: "CH",
    accent: "#D8622F",
    money: 5100,
    stocks: { etch: 2, bolt: 2, roam: 1, fern: 1 },
    hand: ["2E", "4J", "8D", "10A", "6B", "1C"],
  },
  {
    id: "courtney",
    name: "Courtney",
    initials: "CO",
    accent: "#2E9A63",
    money: 1800,
    stocks: { weave: 1, etch: 4, roam: 2 },
    hand: ["5J", "7H", "3D", "9E", "10G", "2A"],
  },
  {
    id: "amanda",
    name: "Amanda",
    initials: "AM",
    accent: "#7A5BD1",
    money: 0,
    stocks: { bolt: 1, roam: 3, fern: 1 },
    hand: ["6I", "4G", "8J", "1J", "7A", "6G"],
  },
];

export function playerById(id: string): Player {
  const p = PLAYERS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown player: ${id}`);
  return p;
}

/** Stock cards still sitting in the stock market tray. */
export function trayRemaining(id: CorpId, players: Player[] = PLAYERS): number {
  const held = players.reduce((sum, p) => sum + (p.stocks[id] ?? 0), 0);
  return STOCK_SUPPLY - held;
}

export function totalStocks(stocks: Holdings): number {
  return Object.values(stocks).reduce((a, b) => a + (b ?? 0), 0);
}

/* -------------------------------------------------------------------------- */
/* The live game board (mid-game snapshot)                                    */
/* -------------------------------------------------------------------------- */

const LIVE_TILES: PlacedTile[] = [
  ...withHq(block([2, 5], ["B", "C"], "etch"), "3B"),
  ...withHq(tiles(["8B", "9B", "10B", "9A", "9C"], "bolt"), "9B"),
  ...withHq(tiles(["4E", "5E", "5F"], "weave"), "5E"),
  ...withHq(tiles(["8F", "8G"], "fern"), "8F"),
  ...withHq(
    tiles(
      ["1G", "1H", "2H", "3H", "4H", "5H", "1I", "2I", "3I", "4I", "2J", "3J"],
      "roam",
    ),
    "3H",
  ),
  ...tiles(["7D", "10E", "1E", "7J", "10I"], "unincorporated"),
];

export const LIVE_BOARD: BoardMap = toBoard(LIVE_TILES);

/** Corporations currently on the board, largest first. */
export interface CorpStanding {
  id: CorpId;
  size: number;
  hq: TileId;
}

export const LIVE_CORPS: CorpStanding[] = [
  { id: "roam", size: 12, hq: "3H" },
  { id: "etch", size: 8, hq: "3B" },
  { id: "bolt", size: 5, hq: "9B" },
  { id: "weave", size: 3, hq: "5E" },
  { id: "fern", size: 2, hq: "8F" },
];

export const AVAILABLE_HQ: CorpId[] = ["spark", "nest"];

export interface GameState {
  round: number;
  currentPlayerId: string;
  /** 1 = place a tile, 2 = buy stocks, 3 = draw a tile. */
  phase: 1 | 2 | 3;
  stocksBoughtThisTurn: number;
  tilesInBag: number;
  openHoldings: boolean;
}

export const LIVE_GAME: GameState = {
  round: 7,
  currentPlayerId: "liz",
  phase: 1,
  stocksBoughtThisTurn: 0,
  tilesInBag: 41,
  openHoldings: true,
};

/* -------------------------------------------------------------------------- */
/* Activity log                                                              */
/* -------------------------------------------------------------------------- */

export type LogKind =
  | "place"
  | "found"
  | "buy"
  | "merge"
  | "bonus"
  | "draw"
  | "note";

export interface LogEntry {
  id: string;
  kind: LogKind;
  /** Player names are proper nouns and stay untranslated. */
  player?: string;
  textKey: string;
  textParams?: Record<string, string | number>;
  detailKey?: string;
  detailParams?: Record<string, string | number>;
  whenKey: string;
  whenParams?: Record<string, string | number>;
}

export const ACTIVITY_LOG: LogEntry[] = [
  {
    id: "l1",
    kind: "draw",
    player: "Amanda",
    textKey: "game.log.drewTile",
    whenKey: "common.time.justNow",
  },
  {
    id: "l2",
    kind: "note",
    player: "Amanda",
    textKey: "game.log.outOfMoney",
    detailKey: "game.log.outOfMoneyDetail",
    whenKey: "common.time.justNow",
  },
  {
    id: "l3",
    kind: "place",
    player: "Amanda",
    textKey: "game.log.placedTile",
    textParams: { tile: "8G" },
    detailKey: "game.log.fernGrew",
    detailParams: { size: 2 },
    whenKey: "common.time.minutesAgo",
    whenParams: { count: 1 },
  },
  {
    id: "l4",
    kind: "buy",
    player: "Courtney",
    textKey: "game.log.boughtEtchRoam",
    detailKey: "game.log.paidBank",
    detailParams: { amount: "$2,100" },
    whenKey: "common.time.minutesAgo",
    whenParams: { count: 3 },
  },
  {
    id: "l5",
    kind: "found",
    player: "Courtney",
    textKey: "game.log.foundedAt",
    textParams: { corp: "Fern", tile: "8F" },
    detailKey: "game.log.founderBonus",
    whenKey: "common.time.minutesAgo",
    whenParams: { count: 3 },
  },
  {
    id: "l6",
    kind: "bonus",
    player: "Liz",
    textKey: "game.log.receivedPrimary",
    detailKey: "game.log.receivedPrimaryDetail",
    detailParams: { amount: "$6,000", size: 6 },
    whenKey: "common.time.minutesAgo",
    whenParams: { count: 8 },
  },
  {
    id: "l7",
    kind: "merge",
    player: "Charlie",
    textKey: "game.log.merged",
    textParams: { defunct: "Nest", survivor: "Roam" },
    detailKey: "game.log.mergedDetail",
    detailParams: { corp: "Roam" },
    whenKey: "common.time.minutesAgo",
    whenParams: { count: 8 },
  },
  {
    id: "l8",
    kind: "place",
    player: "Charlie",
    textKey: "game.log.placedTile",
    textParams: { tile: "4H" },
    whenKey: "common.time.minutesAgo",
    whenParams: { count: 8 },
  },
];

/* -------------------------------------------------------------------------- */
/* Merger scenario — the rulebook's Etch / Bolt example                       */
/* -------------------------------------------------------------------------- */

const MERGER_TILES: PlacedTile[] = [
  ...withHq(tiles(["7F", "7G", "8F", "8G", "8H", "9G", "9H"], "etch"), "8G"),
  ...withHq(tiles(["4E", "5D", "5E", "6D", "6E"], "bolt"), "5E"),
  ...withHq(tiles(["1B", "2B", "3B", "1C", "2C", "1D"], "weave"), "2B"),
  ...tiles(["10A", "3J", "6J"], "unincorporated"),
  { id: "6F", owner: "unincorporated", pending: true },
];

export const MERGER_BOARD: BoardMap = toBoard(MERGER_TILES);

export interface MergerParticipant {
  playerId: string;
  stocks: number;
  rank: "primary" | "secondary" | "tertiary" | null;
  bonus: number;
}

export interface MergerScenario {
  mergemakerId: string;
  tilePlaced: TileId;
  survivor: { id: CorpId; size: number; newSize: number };
  defunct: { id: CorpId; size: number };
  /** Turn order for disposing of defunct stock, mergemaker first. */
  disposalOrder: string[];
  participants: MergerParticipant[];
}

export const MERGER: MergerScenario = {
  mergemakerId: "charlie",
  tilePlaced: "6F",
  survivor: { id: "etch", size: 7, newSize: 13 },
  defunct: { id: "bolt", size: 5 },
  disposalOrder: ["charlie", "courtney", "amanda", "liz"],
  participants: [
    { playerId: "liz", stocks: 3, rank: "primary", bonus: 7000 },
    { playerId: "charlie", stocks: 2, rank: "secondary", bonus: 5000 },
    { playerId: "amanda", stocks: 1, rank: "tertiary", bonus: 3500 },
    { playerId: "courtney", stocks: 0, rank: null, bonus: 0 },
  ],
};

/* -------------------------------------------------------------------------- */
/* Unplayable tiles                                                          */
/* -------------------------------------------------------------------------- */

/** Rendered with the message key `game.unplayableReason`. */
export interface UnplayableTile {
  id: TileId;
  params: { a: string; aSize: number; b: string; bSize: number };
}

export const UNPLAYABLE_TILES: UnplayableTile[] = [
  { id: "6H", params: { a: "Roam", aSize: 12, b: "Etch", bSize: 11 } },
  { id: "2G", params: { a: "Roam", aSize: 12, b: "Spark", bSize: 10 } },
];

/* -------------------------------------------------------------------------- */
/* End of game                                                               */
/* -------------------------------------------------------------------------- */

/** 82 of the 100 building tiles played; every empty space touches a corporation. */
const FINAL_TILES: PlacedTile[] = [
  ...withHq(block([1, 6], ["A", "G"], "roam"), "3D"),
  ...withHq(block([8, 10], ["A", "E"], "etch"), "9B"),
  ...withHq(
    [...block([8, 10], ["G", "J"], "bolt"), ...tiles(["7H", "7I", "7J"], "bolt")],
    "9H",
  ),
  ...withHq(block([1, 5], ["I", "J"], "fern"), "3I"),
];

export const FINAL_BOARD: BoardMap = toBoard(FINAL_TILES);

export interface FinalCorp {
  id: CorpId;
  size: number;
  safe: boolean;
  payouts: {
    playerId: string;
    rank: "primary" | "secondary" | "tertiary";
    amount: number;
    stocks: number;
    tied?: boolean;
  }[];
}

export const FINAL_CORPS: FinalCorp[] = [
  {
    id: "roam",
    size: 42,
    safe: true,
    payouts: [
      { playerId: "liz", rank: "primary", amount: 12000, stocks: 8 },
      { playerId: "amanda", rank: "secondary", amount: 8200, stocks: 6 },
      { playerId: "charlie", rank: "tertiary", amount: 6000, stocks: 4 },
    ],
  },
  {
    id: "etch",
    size: 15,
    safe: true,
    payouts: [
      { playerId: "courtney", rank: "primary", amount: 7000, stocks: 7 },
      { playerId: "liz", rank: "secondary", amount: 5000, stocks: 5 },
      { playerId: "charlie", rank: "tertiary", amount: 3500, stocks: 2 },
    ],
  },
  {
    id: "bolt",
    size: 15,
    safe: true,
    payouts: [
      { playerId: "charlie", rank: "primary", amount: 7600, stocks: 5, tied: true },
      { playerId: "amanda", rank: "primary", amount: 7600, stocks: 5, tied: true },
      { playerId: "liz", rank: "tertiary", amount: 4500, stocks: 3 },
    ],
  },
  {
    id: "fern",
    size: 10,
    safe: true,
    payouts: [
      { playerId: "amanda", rank: "primary", amount: 8000, stocks: 6 },
      { playerId: "courtney", rank: "secondary", amount: 5700, stocks: 4 },
      { playerId: "liz", rank: "tertiary", amount: 4000, stocks: 1 },
    ],
  },
];

/** Holdings at the final bell, sold back to the bank at board price. */
export const FINAL_HOLDINGS: Record<string, Holdings & { cashOnHand: number }> = {
  liz: { cashOnHand: 9400, roam: 8, etch: 5, bolt: 3, fern: 1, weave: 2 },
  charlie: { cashOnHand: 6100, roam: 4, etch: 2, bolt: 5, fern: 0, spark: 3 },
  courtney: { cashOnHand: 4700, roam: 2, etch: 7, bolt: 1, fern: 4 },
  amanda: { cashOnHand: 5200, roam: 6, etch: 1, bolt: 5, fern: 6 },
};

/** Corporations that left the board — their stock is worth nothing. */
export const WORTHLESS_CORPS: CorpId[] = ["weave", "spark", "nest"];

export const GAME_END_TRIGGER = {
  announcedBy: "courtney",
  /** Feeds the message key `end.trigger`. */
  largestSize: 42,
  round: 24,
};

/* -------------------------------------------------------------------------- */
/* Setup screen content                                                      */
/* -------------------------------------------------------------------------- */

export const STARTING_BILLS = [
  { denomination: 1000, count: 4 },
  { denomination: 500, count: 3 },
  { denomination: 100, count: 5 },
];

/** Draw to see who goes first — closest tile to 1A. */
export const FIRST_PLAYER_DRAW = [
  { playerId: "courtney", tile: "3A" },
  { playerId: "liz", tile: "2C" },
  { playerId: "charlie", tile: "8A" },
  { playerId: "amanda", tile: "1D" },
];

export const SUGGESTED_NAMES = [
  "Liz",
  "Charlie",
  "Courtney",
  "Amanda",
  "Sam",
  "Priya",
];

/* -------------------------------------------------------------------------- */
/* Reference content                                                         */
/* -------------------------------------------------------------------------- */
/* Prose for the tips, two-player and rules screens lives in /messages.       */

/** A sample two-player bonus determination, tray included. */
export const TWO_PLAYER_EXAMPLE = {
  defunct: "bolt" as CorpId,
  size: 5,
  drawnTile: "9F",
  shareholders: [
    { name: "Stock market tray", stocks: 9, rank: "primary", bonus: 7000, isTray: true },
    { name: "Liz", stocks: 4, rank: "secondary", bonus: 5000, isTray: false },
    { name: "Charlie", stocks: 2, rank: "tertiary", bonus: 3500, isTray: false },
  ],
};

/** Labels come from `rules.contents.items.<key>`. */
export const GAME_CONTENTS = [
  { key: "gameboard", qty: 1 },
  { key: "buildingTiles", qty: 100 },
  { key: "hq", qty: 7 },
  { key: "banners", qty: 11 },
  { key: "tray", qty: 1 },
  { key: "stockCards", qty: 168 },
  { key: "infoCards", qty: 6 },
  { key: "moneyPack", qty: 1 },
];

export const CORP_ROSTER = CORPORATIONS;

/* -------------------------------------------------------------------------- */
/* Hand annotations — what each tile in the active player's rack would do      */
/* -------------------------------------------------------------------------- */

export type TileEffect = "nothing" | "found" | "grow" | "merge" | "unplayable";

export interface HandHint {
  effect: TileEffect;
  /** Message key under `game.hints`, rendered with `labelParams`. */
  labelKey: string;
  labelParams?: Record<string, string | number>;
  corpId?: CorpId;
  /** Tiles that become incorporated together when this tile founds a corp. */
  foundsWith?: string[];
}

export const HAND_HINTS: Record<string, HandHint> = {
  "6F": {
    effect: "grow",
    labelKey: "game.hints.grow",
    labelParams: { corp: "Weave", size: 4 },
    corpId: "weave",
  },
  "10J": { effect: "nothing", labelKey: "game.hints.nothing" },
  "7C": {
    effect: "found",
    labelKey: "game.hints.found",
    labelParams: { tile: "7D" },
    foundsWith: ["7C", "7D"],
  },
  "1A": { effect: "nothing", labelKey: "game.hints.nothing" },
  "3F": { effect: "nothing", labelKey: "game.hints.nothing" },
  "9I": {
    effect: "found",
    labelKey: "game.hints.found",
    labelParams: { tile: "10I" },
    foundsWith: ["9I", "10I"],
  },
};
