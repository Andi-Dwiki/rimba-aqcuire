import { z } from "zod";

import { BOARD_COLS, BOARD_ROWS } from "@/lib/board";
import { MAX_STOCK_PURCHASE } from "@/lib/corporations";

const tileLabel = z
  .string()
  .trim()
  .toUpperCase()
  .refine((value) => {
    const match = /^(\d{1,2})([A-J])$/.exec(value);
    if (!match) return false;
    const col = Number(match[1]);
    return (
      col >= 1 &&
      col <= BOARD_COLS &&
      (BOARD_ROWS as readonly string[]).includes(match[2])
    );
  }, "invalidTile");

const corpId = z.enum(["weave", "etch", "spark", "fern", "nest", "bolt", "roam"]);

/**
 * What the create-game form holds. React Hook Form already gives us a real
 * number and boolean, so no coercion here — that keeps the resolver's input and
 * output types identical and the form fully type-checked.
 */
export const createGameFormSchema = z.object({
  name: z.string().trim().min(2).max(48),
  maxPlayers: z.number().int().min(2).max(6),
  openHoldings: z.boolean(),
  /** Display name for the host's own seat. */
  playerName: z.string().trim().max(24).optional(),
});

/** The API shape: same rules, but tolerant of string/number JSON from clients. */
export const createGameSchema = createGameFormSchema.extend({
  maxPlayers: z.coerce.number().int().min(2).max(6),
  openHoldings: z.coerce.boolean(),
});

export const joinGameSchema = z.object({
  joinCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6}$/, "invalidCode"),
  playerName: z.string().trim().min(1).max(24).optional(),
});

export const updateGameSchema = z.object({
  openHoldings: z.boolean().optional(),
  status: z.literal("ABANDONED").optional(),
});

export const placeTileSchema = z.object({ tile: tileLabel });

export const foundCorporationSchema = z.object({
  tile: tileLabel,
  corporationId: corpId,
  /** Which of the newly incorporated tiles carries the headquarters. */
  hqTile: tileLabel,
});

export const buyStocksSchema = z.object({
  cart: z
    .array(
      z.object({
        corporationId: corpId,
        quantity: z.coerce.number().int().min(1).max(MAX_STOCK_PURCHASE),
      }),
    )
    .min(1)
    .max(MAX_STOCK_PURCHASE)
    .refine(
      (cart) =>
        cart.reduce((sum, item) => sum + item.quantity, 0) <= MAX_STOCK_PURCHASE,
      "tooManyStocks",
    )
    .refine(
      (cart) => new Set(cart.map((item) => item.corporationId)).size === cart.length,
      "duplicateCorporation",
    ),
});

export const discardUnplayableSchema = z.object({
  tiles: z.array(tileLabel).min(1).max(6),
});

export const chooseSurvivorSchema = z.object({ corporationId: corpId });

export const disposalSchema = z.object({
  defunctId: z.string().min(1),
  keep: z.coerce.number().int().min(0).max(25),
  sell: z.coerce.number().int().min(0).max(25),
  /** Traded two-for-one, so this must be even. */
  trade: z.coerce
    .number()
    .int()
    .min(0)
    .max(25)
    .refine((value) => value % 2 === 0, "tradeInPairs"),
});

export type ChooseSurvivorInput = z.infer<typeof chooseSurvivorSchema>;
export type DisposalInput = z.infer<typeof disposalSchema>;
export type CreateGameFormValues = z.infer<typeof createGameFormSchema>;
export type CreateGameInput = z.infer<typeof createGameSchema>;
export type JoinGameInput = z.infer<typeof joinGameSchema>;
export type PlaceTileInput = z.infer<typeof placeTileSchema>;
export type FoundCorporationInput = z.infer<typeof foundCorporationSchema>;
export type BuyStocksInput = z.infer<typeof buyStocksSchema>;
