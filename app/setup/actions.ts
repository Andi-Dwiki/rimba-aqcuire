"use server";

import { revalidatePath } from "next/cache";

import { currentUserId } from "@/lib/auth";
import { AppError } from "@/lib/server/errors";
import { abandonGame, createGame, joinGame, startGame } from "@/lib/server/game-service";
import { createGameSchema, joinGameSchema } from "@/lib/validation/game";

export type SetupResult<T> =
  | { ok: true; data: T }
  | { ok: false; messageKey: string };

async function run<T>(fn: (userId: string) => Promise<T>): Promise<SetupResult<T>> {
  const userId = await currentUserId();
  if (!userId) return { ok: false, messageKey: "errors.unauthorized" };
  try {
    return { ok: true, data: await fn(userId) };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, messageKey: error.messageKey };
    console.error("[setup] unhandled", error);
    return { ok: false, messageKey: "errors.internal" };
  }
}

export async function createGameAction(input: unknown) {
  const parsed = createGameSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, messageKey: "errors.validation" };
  const result = await run((userId) => createGame(userId, parsed.data));
  if (result.ok) revalidatePath("/games");
  return result;
}

export async function joinGameAction(input: unknown) {
  const parsed = joinGameSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, messageKey: "errors.invalidCode" };
  const result = await run((userId) => joinGame(userId, parsed.data));
  if (result.ok) revalidatePath("/games");
  return result;
}

export async function abandonGameAction(gameId: string) {
  const result = await run((userId) => abandonGame(gameId, userId));
  if (result.ok) {
    revalidatePath("/games");
    revalidatePath("/game");
  }
  return result;
}

export async function startGameAction(gameId: string) {
  const result = await run((userId) => startGame(gameId, userId));
  if (result.ok) {
    revalidatePath("/game");
    revalidatePath(`/setup/lobby/${gameId}`);
  }
  return result;
}
