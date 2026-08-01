"use server";

import { revalidatePath } from "next/cache";

import { currentUserId } from "@/lib/auth";
import type { CorpId } from "@/lib/corporations";
import { AppError } from "@/lib/server/errors";
import {
  buyStocks,
  discardUnplayable,
  drawTileAndEndTurn,
  foundCorporation,
  placeTile,
  skipBuying,
  updateHouseRules,
} from "@/lib/server/game-service";
import {
  buyStocksSchema,
  discardUnplayableSchema,
  foundCorporationSchema,
  placeTileSchema,
} from "@/lib/validation/game";

/** Uniform result shape so the client can toast an i18n key on failure. */
export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; messageKey: string; details?: Record<string, string | number> };

async function run<T>(fn: (userId: string) => Promise<T>): Promise<ActionResult<T>> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, messageKey: "errors.unauthorized" };
  try {
    const data = await fn(userId);
    revalidatePath("/game");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, messageKey: error.messageKey, details: error.details };
    }
    console.error("[action] unhandled", error);
    return { ok: false, messageKey: "errors.internal" };
  }
}

export async function placeTileAction(gameId: string, tile: string) {
  const parsed = placeTileSchema.safeParse({ tile });
  if (!parsed.success) return { ok: false as const, messageKey: "errors.invalidTile" };
  return run((userId) => placeTile(gameId, userId, parsed.data.tile));
}

export async function foundCorporationAction(
  gameId: string,
  input: { tile: string; corporationId: CorpId; hqTile: string },
) {
  const parsed = foundCorporationSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, messageKey: "errors.validation" };
  return run((userId) => foundCorporation(gameId, userId, parsed.data));
}

export async function buyStocksAction(
  gameId: string,
  cart: { corporationId: CorpId; quantity: number }[],
) {
  const parsed = buyStocksSchema.safeParse({ cart });
  if (!parsed.success) return { ok: false as const, messageKey: "errors.validation" };
  return run((userId) => buyStocks(gameId, userId, parsed.data));
}

export async function skipBuyingAction(gameId: string) {
  return run((userId) => skipBuying(gameId, userId));
}

export async function drawTileAction(gameId: string) {
  return run((userId) => drawTileAndEndTurn(gameId, userId));
}

export async function discardUnplayableAction(gameId: string, tiles: string[]) {
  const parsed = discardUnplayableSchema.safeParse({ tiles });
  if (!parsed.success) return { ok: false as const, messageKey: "errors.validation" };
  return run((userId) => discardUnplayable(gameId, userId, parsed.data.tiles));
}

export async function toggleHoldingsAction(gameId: string, openHoldings: boolean) {
  return run((userId) => updateHouseRules(gameId, userId, openHoldings));
}
