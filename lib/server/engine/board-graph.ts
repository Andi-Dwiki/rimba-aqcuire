import { BOARD_COLS, BOARD_ROWS } from "@/lib/board";
import type { CorpId } from "@/lib/corporations";

/** A tile as the engine needs it — a thin slice of the `tiles` table. */
export interface EngineTile {
  label: string;
  col: number;
  row: string;
  corporationId: CorpId | null;
}

export function parseLabel(label: string): { col: number; row: string } {
  const match = /^(\d{1,2})([A-J])$/.exec(label.toUpperCase());
  if (!match) throw new Error(`Invalid tile label: ${label}`);
  return { col: Number(match[1]), row: match[2] };
}

export function makeLabel(col: number, row: string): string {
  return `${col}${row}`;
}

/** Reading order distance from 1A: 1A → 10A → 1B. Lower goes first. */
export function distanceFrom1A(label: string): number {
  const { col, row } = parseLabel(label);
  return BOARD_ROWS.indexOf(row as (typeof BOARD_ROWS)[number]) * BOARD_COLS + (col - 1);
}

/** Orthogonal neighbours inside the 10 × 10 grid — diagonals never connect. */
export function neighbourLabels(label: string): string[] {
  const { col, row } = parseLabel(label);
  const rowIndex = BOARD_ROWS.indexOf(row as (typeof BOARD_ROWS)[number]);
  const out: string[] = [];

  if (col > 1) out.push(makeLabel(col - 1, row));
  if (col < BOARD_COLS) out.push(makeLabel(col + 1, row));
  if (rowIndex > 0) out.push(makeLabel(col, BOARD_ROWS[rowIndex - 1]));
  if (rowIndex < BOARD_ROWS.length - 1) out.push(makeLabel(col, BOARD_ROWS[rowIndex + 1]));

  return out;
}

/**
 * Every tile connected to `start` through orthogonal neighbours, `start`
 * included. `placed` holds only tiles already on the board.
 */
export function connectedGroup(
  start: string,
  placed: Map<string, EngineTile>,
  extra: string[] = [],
): Set<string> {
  const present = new Set([...placed.keys(), ...extra]);
  const seen = new Set<string>();
  const queue = [start];

  while (queue.length) {
    const label = queue.pop()!;
    if (seen.has(label) || !present.has(label)) continue;
    seen.add(label);
    for (const next of neighbourLabels(label)) {
      if (!seen.has(next) && present.has(next)) queue.push(next);
    }
  }
  return seen;
}

export function toMap(tiles: EngineTile[]): Map<string, EngineTile> {
  return new Map(tiles.map((tile) => [tile.label, tile]));
}

/** Tiles per corporation currently on the board. */
export function corporationSizes(
  tiles: EngineTile[],
): Partial<Record<CorpId, number>> {
  const sizes: Partial<Record<CorpId, number>> = {};
  for (const tile of tiles) {
    if (!tile.corporationId) continue;
    sizes[tile.corporationId] = (sizes[tile.corporationId] ?? 0) + 1;
  }
  return sizes;
}
