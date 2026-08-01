/**
 * Client-facing shapes returned by the game API (`GET /api/games/:id`) — the
 * serialisable half of `GameState` in lib/server/game-service.ts.
 */
import type { CorpId } from "@/lib/corporations";

/** What the engine says a tile in your rack would do if played now. */
export type TileEffect = "NOTHING" | "FOUND" | "GROW" | "MERGE" | "ILLEGAL";

export interface HandTile {
  label: string;
  effect: TileEffect;
  corporationId: CorpId | null;
  newSize: number | null;
  foundsWith: string[] | null;
  blocked: string | null;
}

export interface PlayerView {
  id: string;
  name: string;
  initials: string;
  accent: string;
  seat: number;
  isBanker: boolean;
  isMe: boolean;
  /** null when holdings are secret and this is not you. */
  money: number | null;
  stocks: Partial<Record<CorpId, number>> | null;
  handCount: number;
}

export interface CorporationView {
  id: CorpId;
  size: number;
  safe: boolean;
  hqTile: string | null;
  stocksLeft: number;
  price: number;
}

export interface BoardTileView {
  label: string;
  corporationId: string | null;
  isHeadquarters: boolean;
}

export type LogKind = "place" | "found" | "buy" | "merge" | "bonus" | "draw" | "note";

export interface LogEntry {
  id: string;
  kind: LogKind;
  playerName: string | null;
  messageKey: string;
  messageParams: Record<string, string | number> | null;
  detailKey: string | null;
  detailParams: Record<string, string | number> | null;
  createdAt: string;
}

export interface UnplayableTile {
  label: string;
  params: { a: string; aSize: number; b: string; bSize: number };
}

export interface GameTableState {
  game: {
    id: string;
    name: string;
    joinCode: string;
    status: "LOBBY" | "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
    round: number;
    phase: "PLACE_TILE" | "MERGER_PENDING" | "BUY_STOCKS" | "DRAW_TILE";
    openHoldings: boolean;
    maxPlayers: number;
    isHost: boolean;
    currentPlayerId: string | null;
    tilesInBag: number;
    hasResult: boolean;
    turnNumber: number;
    /** Stocks bought so far in the current turn (0–3). */
    stocksBought: number;
  };
  me: {
    playerId: string;
    name: string;
    money: number;
    isBanker: boolean;
    isMyTurn: boolean;
    hand: HandTile[];
    setAside: string[];
  };
  players: PlayerView[];
  board: BoardTileView[];
  corporations: CorporationView[];
  availableCorporations: CorpId[];
  trayRemaining: Record<CorpId, number>;
  pendingMerger: {
    id: string;
    status: string;
    survivorId: string | null;
    mergemakerId: string;
  } | null;
  events: LogEntry[];
}

/** Maps the engine's placement kinds onto the existing i18n effect labels. */
export const EFFECT_KEY: Record<TileEffect, string> = {
  NOTHING: "nothing",
  FOUND: "found",
  GROW: "grow",
  MERGE: "merge",
  ILLEGAL: "unplayable",
};

/** Turn phases into the 1 / 2 / 3 step numbers the turn tracker renders. */
export function phaseToStep(phase: GameTableState["game"]["phase"]): 1 | 2 | 3 {
  if (phase === "BUY_STOCKS") return 2;
  if (phase === "DRAW_TILE") return 3;
  return 1;
}
