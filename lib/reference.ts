/**
 * Rulebook reference data — facts printed on the box and info card, not game
 * state. Labels are translated via `rules.contents.items.<key>`.
 */
import type { CorpId } from "@/lib/corporations";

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

export const STARTING_BILLS = [
  { denomination: 1000, count: 4 },
  { denomination: 500, count: 3 },
  { denomination: 100, count: 5 },
];

/** The two-player worked example from the rulebook. */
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
