"use server";

import { revalidatePath } from "next/cache";

import { currentUserId } from "@/lib/auth";
import type { CorpId } from "@/lib/corporations";
import { announceEndGame } from "@/lib/server/endgame-service";
import { AppError } from "@/lib/server/errors";
import {
  chooseSurvivor,
  disposeDefunctStock,
  payMergerBonuses,
} from "@/lib/server/merger-service";
import { chooseSurvivorSchema, disposalSchema } from "@/lib/validation/game";

export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; messageKey: string; details?: Record<string, string | number> };

async function run<T>(fn: (userId: string) => Promise<T>): Promise<ActionResult<T>> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, messageKey: "errors.unauthorized" };
  try {
    const data = await fn(userId);
    revalidatePath("/game");
    revalidatePath("/game/merger");
    revalidatePath("/game/end");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, messageKey: error.messageKey, details: error.details };
    }
    console.error("[merger-action] unhandled", error);
    return { ok: false, messageKey: "errors.internal" };
  }
}

export async function chooseSurvivorAction(gameId: string, corporationId: CorpId) {
  const parsed = chooseSurvivorSchema.safeParse({ corporationId });
  if (!parsed.success) return { ok: false as const, messageKey: "errors.validation" };
  return run((userId) => chooseSurvivor(gameId, userId, parsed.data.corporationId));
}

export async function payBonusesAction(gameId: string) {
  return run((userId) => payMergerBonuses(gameId, userId));
}

export async function disposeStockAction(
  gameId: string,
  input: { defunctId: string; keep: number; sell: number; trade: number },
) {
  const parsed = disposalSchema.safeParse(input);
  if (!parsed.success) {
    const pairs = parsed.error.issues.some((i) => i.message === "tradeInPairs");
    return {
      ok: false as const,
      messageKey: pairs ? "errors.tradeInPairs" : "errors.validation",
    };
  }
  return run((userId) => disposeDefunctStock(gameId, userId, parsed.data));
}

export async function announceEndGameAction(gameId: string) {
  return run((userId) => announceEndGame(gameId, userId));
}
