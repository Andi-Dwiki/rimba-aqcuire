import type { CorpId } from "./corporations";

export const BOARD_COLS = 10; // 1 – 10
export const BOARD_ROWS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"] as const;

export type Row = (typeof BOARD_ROWS)[number];
/** Tile ids look like `6F` — column first, then row letter. */
export type TileId = string;

export const ALL_TILES: TileId[] = BOARD_ROWS.flatMap((row) =>
  Array.from({ length: BOARD_COLS }, (_, i) => `${i + 1}${row}`),
);

export type TileOwner = CorpId | "unincorporated";

export interface PlacedTile {
  id: TileId;
  owner: TileOwner;
  /** A headquarters building sits on this tile. */
  hq?: boolean;
  /** Highlighted as the tile that was just played. */
  fresh?: boolean;
  /** Highlighted as the tile about to be played (merger previews). */
  pending?: boolean;
}

export type BoardMap = Record<TileId, PlacedTile>;

export function toBoard(tiles: PlacedTile[]): BoardMap {
  return Object.fromEntries(tiles.map((t) => [t.id, t]));
}

/** Build a rectangular block of tiles, e.g. `block([2,5], ["B","C"], "etch")`. */
export function block(
  cols: [number, number],
  rows: [Row, Row],
  owner: TileOwner,
): PlacedTile[] {
  const r0 = BOARD_ROWS.indexOf(rows[0]);
  const r1 = BOARD_ROWS.indexOf(rows[1]);
  const out: PlacedTile[] = [];
  for (let r = r0; r <= r1; r++) {
    for (let c = cols[0]; c <= cols[1]; c++) {
      out.push({ id: `${c}${BOARD_ROWS[r]}`, owner });
    }
  }
  return out;
}

export function tiles(ids: TileId[], owner: TileOwner): PlacedTile[] {
  return ids.map((id) => ({ id, owner }));
}

/** Mark one tile of a corporation as carrying the headquarters building. */
export function withHq(list: PlacedTile[], hqTile: TileId): PlacedTile[] {
  return list.map((t) => (t.id === hqTile ? { ...t, hq: true } : t));
}

export function sizeOf(board: BoardMap, owner: TileOwner): number {
  return Object.values(board).filter((t) => t.owner === owner).length;
}
