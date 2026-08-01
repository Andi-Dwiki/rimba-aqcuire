import { SAFE_SIZE, type CorpId } from "@/lib/corporations";

import {
  connectedGroup,
  corporationSizes,
  neighbourLabels,
  toMap,
  type EngineTile,
} from "./board-graph";

export type PlacementKind = "NOTHING" | "FOUND" | "GROW" | "MERGE" | "ILLEGAL";

export interface PlacementOutcome {
  kind: PlacementKind;
  /** Which corporation absorbs the tile (GROW) or survives (MERGE). */
  survivor?: CorpId;
  /** Sizes of the merging corporations, excluding the merging tile. */
  merging?: { corporationId: CorpId; size: number }[];
  /** Corporations that go defunct, largest first (MERGE). */
  defunct?: { corporationId: CorpId; size: number }[];
  /** Several corporations tie for largest — the mergemaker must choose. */
  survivorChoices?: CorpId[];
  /** Tiles that become incorporated together (FOUND). */
  newlyIncorporated?: string[];
  /** All tiles that end up owned by the survivor after the placement. */
  absorbed?: string[];
  /** Set when kind === "ILLEGAL". */
  reason?: "TWO_SAFE_CORPORATIONS" | "NO_HEADQUARTERS_AVAILABLE" | "OCCUPIED";
}

export interface PlacementContext {
  /** Tiles already on the board. */
  board: EngineTile[];
  /** Corporations with no headquarters building on the board yet. */
  availableCorporations: CorpId[];
}

/**
 * Classify what happens when `label` is played, following the rulebook:
 * nothing / found a corporation / grow one / merge two or more. The merging
 * tile itself never counts toward a corporation's size when bonuses are read.
 */
export function classifyPlacement(
  label: string,
  { board, availableCorporations }: PlacementContext,
): PlacementOutcome {
  const placed = toMap(board);
  if (placed.has(label)) return { kind: "ILLEGAL", reason: "OCCUPIED" };

  const sizes = corporationSizes(board);
  const neighbours = neighbourLabels(label)
    .map((n) => placed.get(n))
    .filter((tile): tile is EngineTile => Boolean(tile));

  if (neighbours.length === 0) return { kind: "NOTHING" };

  const adjacentCorps = [
    ...new Set(
      neighbours
        .map((tile) => tile.corporationId)
        .filter((id): id is CorpId => Boolean(id)),
    ),
  ];

  // Everything orthogonally reachable from the new tile.
  const group = connectedGroup(label, placed, [label]);

  if (adjacentCorps.length === 0) {
    // Only unincorporated neighbours → founding a corporation.
    if (availableCorporations.length === 0) {
      return { kind: "ILLEGAL", reason: "NO_HEADQUARTERS_AVAILABLE" };
    }
    return {
      kind: "FOUND",
      newlyIncorporated: [...group].sort(),
      absorbed: [...group].sort(),
    };
  }

  if (adjacentCorps.length === 1) {
    const survivor = adjacentCorps[0];
    return {
      kind: "GROW",
      survivor,
      // Unincorporated tiles touching the group join the corporation too.
      absorbed: [...group].sort(),
    };
  }

  // Two or more corporations meet: a merger.
  const merging = adjacentCorps
    .map((corporationId) => ({ corporationId, size: sizes[corporationId] ?? 0 }))
    .sort((a, b) => b.size - a.size);

  const safeCount = merging.filter((corp) => corp.size >= SAFE_SIZE).length;
  if (safeCount >= 2) {
    return { kind: "ILLEGAL", reason: "TWO_SAFE_CORPORATIONS", merging };
  }

  const largest = merging[0].size;
  const tiedForLargest = merging.filter((corp) => corp.size === largest);

  return {
    kind: "MERGE",
    survivor: tiedForLargest.length === 1 ? merging[0].corporationId : undefined,
    survivorChoices:
      tiedForLargest.length > 1 ? tiedForLargest.map((corp) => corp.corporationId) : undefined,
    merging,
    defunct: tiedForLargest.length === 1 ? merging.slice(1) : undefined,
    absorbed: [...group].sort(),
  };
}

/**
 * A tile is unplayable when playing it would merge two safe corporations.
 * Tiles that would form an eighth corporation are *not* unplayable — they wait
 * until a headquarters building frees up.
 */
export function isUnplayable(label: string, context: PlacementContext): boolean {
  const outcome = classifyPlacement(label, {
    ...context,
    // Ignore headquarters availability for this test.
    availableCorporations: context.availableCorporations.length
      ? context.availableCorporations
      : (["weave"] as CorpId[]),
  });
  return outcome.kind === "ILLEGAL" && outcome.reason === "TWO_SAFE_CORPORATIONS";
}

/** Reason a tile cannot be played right now, if any. */
export function placementBlockedReason(
  label: string,
  context: PlacementContext,
): PlacementOutcome["reason"] | null {
  const outcome = classifyPlacement(label, context);
  return outcome.kind === "ILLEGAL" ? (outcome.reason ?? null) : null;
}
