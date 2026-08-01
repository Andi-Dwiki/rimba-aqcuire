import type { Prisma, PrismaClient } from "@prisma/client";

import { ALL_TILES } from "@/lib/board";
import {
  CORPORATIONS,
  HAND_SIZE,
  MAX_STOCK_PURCHASE,
  SAFE_SIZE,
  STARTING_MONEY,
  STOCK_SUPPLY,
  type CorpId,
} from "@/lib/corporations";
import { quote } from "@/lib/price-chart";
import { prisma } from "@/lib/prisma";
import { conflict, forbidden, notFound } from "@/lib/server/errors";
import {
  distanceFrom1A,
  parseLabel,
  type EngineTile,
} from "@/lib/server/engine/board-graph";
import { classifyPlacement, isUnplayable } from "@/lib/server/engine/placement";
import { generateJoinCode, shuffleWithSeed } from "@/lib/server/engine/shuffle";
import type {
  BuyStocksInput,
  CreateGameInput,
  JoinGameInput,
} from "@/lib/validation/game";

type Tx = Prisma.TransactionClient | PrismaClient;

const IN_PLAY_CORPS = CORPORATIONS.map((corp) => corp.id);

const SEAT_ACCENTS = [
  "#2C8FC9",
  "#D8622F",
  "#2E9A63",
  "#7A5BD1",
  "#C43E8E",
  "#E0A62B",
];

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function tierOf(id: CorpId) {
  return CORPORATIONS.find((corp) => corp.id === id)!.tier;
}

/* -------------------------------------------------------------------------- */
/* Lobby                                                                      */
/* -------------------------------------------------------------------------- */

export async function createGame(userId: string, input: CreateGameInput) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });
  if (!user) throw notFound("errors.userNotFound");

  const name = input.playerName?.trim() || user.name;

  // Retry on the astronomically unlikely join-code collision.
  for (let attempt = 0; attempt < 5; attempt++) {
    const joinCode = generateJoinCode();
    try {
      return await prisma.game.create({
        data: {
          name: input.name,
          joinCode,
          hostId: userId,
          maxPlayers: input.maxPlayers,
          openHoldings: input.openHoldings,
          shuffleSeed: crypto.randomUUID(),
          players: {
            create: {
              userId,
              name,
              initials: initialsFor(name),
              accent: SEAT_ACCENTS[0],
              seat: 0,
              isBanker: true,
              money: STARTING_MONEY,
            },
          },
        },
        select: { id: true, joinCode: true },
      });
    } catch (error) {
      const isUniqueViolation =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: string }).code === "P2002";
      if (!isUniqueViolation || attempt === 4) throw error;
    }
  }
  throw conflict("errors.joinCodeUnavailable");
}

export async function joinGame(userId: string, input: JoinGameInput) {
  const game = await prisma.game.findUnique({
    where: { joinCode: input.joinCode },
    include: { players: { orderBy: { seat: "asc" } } },
  });
  if (!game) throw notFound("errors.gameNotFound");

  const existing = game.players.find((player) => player.userId === userId);
  if (existing) return { id: game.id, alreadySeated: true };

  if (game.status !== "LOBBY") throw conflict("errors.gameAlreadyStarted");
  if (game.players.length >= game.maxPlayers) throw conflict("errors.gameFull");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });
  if (!user) throw notFound("errors.userNotFound");
  const name = input.playerName?.trim() || user.name;
  const seat = game.players.length;

  await prisma.player.create({
    data: {
      gameId: game.id,
      userId,
      name,
      initials: initialsFor(name),
      accent: SEAT_ACCENTS[seat % SEAT_ACCENTS.length],
      seat,
      money: STARTING_MONEY,
    },
  });

  await logEvent(prisma, {
    gameId: game.id,
    kind: "note",
    messageKey: "game.log.playerJoined",
    messageParams: { name },
  });

  return { id: game.id, alreadySeated: false };
}

/**
 * Deal the game: shuffle the 100 tiles, run the first-player draw (closest tile
 * to 1A goes first), give everyone six tiles, and open turn 1.
 */
export async function startGame(gameId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      include: { players: { orderBy: { seat: "asc" } } },
    });
    if (!game) throw notFound("errors.gameNotFound");
    if (game.hostId !== userId) throw forbidden("errors.hostOnly");
    if (game.status !== "LOBBY") throw conflict("errors.gameAlreadyStarted");
    if (game.players.length < 2) throw conflict("errors.needTwoPlayers");

    const bag = shuffleWithSeed(ALL_TILES, game.shuffleSeed);

    // 1. First-player draw: one tile each, played faceup, closest to 1A starts.
    const draws = game.players.map((player, index) => ({
      player,
      label: bag[index],
    }));
    const first = draws.reduce((best, current) =>
      distanceFrom1A(current.label) < distanceFrom1A(best.label) ? current : best,
    );

    // 2. Deal six tiles each from the rest of the bag.
    let cursor = draws.length;
    const hands = new Map<string, string[]>();
    for (const player of game.players) {
      hands.set(player.id, bag.slice(cursor, cursor + HAND_SIZE));
      cursor += HAND_SIZE;
    }

    const drawLabels = new Set(draws.map((draw) => draw.label));
    const handOwner = new Map<string, string>();
    for (const [playerId, labels] of hands) {
      for (const label of labels) handOwner.set(label, playerId);
    }

    await tx.tile.createMany({
      data: bag.map((label, bagOrder) => {
        const { col, row } = parseLabel(label);
        const holderId = handOwner.get(label);
        return {
          gameId,
          label,
          col,
          row,
          bagOrder,
          location: drawLabels.has(label)
            ? ("BOARD" as const)
            : holderId
              ? ("HAND" as const)
              : ("BAG" as const),
          holderId: holderId ?? null,
          placedOnTurn: drawLabels.has(label) ? 0 : null,
        };
      }),
    });

    // 3. A per-game row for each of the seven corporations in play.
    await tx.gameCorporation.createMany({
      data: IN_PLAY_CORPS.map((corporationId) => ({ gameId, corporationId })),
    });

    for (const draw of draws) {
      await tx.player.update({
        where: { id: draw.player.id },
        data: { drawTile: draw.label },
      });
    }

    await tx.game.update({
      where: { id: gameId },
      data: {
        status: "IN_PROGRESS",
        round: 1,
        phase: "PLACE_TILE",
        currentPlayerId: first.player.id,
        startedAt: new Date(),
      },
    });

    await tx.turn.create({
      data: {
        gameId,
        playerId: first.player.id,
        number: 1,
        phase: "PLACE_TILE",
      },
    });

    await logEvent(tx, {
      gameId,
      kind: "note",
      messageKey: "game.log.gameStarted",
      messageParams: { name: first.player.name },
      detailKey: "game.log.gameStartedDetail",
      detailParams: { tile: first.label },
    });

    return { firstPlayerId: first.player.id };
  });
}

export async function updateHouseRules(
  gameId: string,
  userId: string,
  openHoldings: boolean,
) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    select: { hostId: true },
  });
  if (!game) throw notFound("errors.gameNotFound");
  if (game.hostId !== userId) throw forbidden("errors.hostOnly");

  return prisma.game.update({
    where: { id: gameId },
    data: { openHoldings },
    select: { id: true, openHoldings: true },
  });
}

export async function abandonGame(gameId: string, userId: string) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    select: { hostId: true, status: true },
  });
  if (!game) throw notFound("errors.gameNotFound");
  if (game.hostId !== userId) throw forbidden("errors.hostOnly");
  if (game.status === "COMPLETED") throw conflict("errors.gameCompleted");

  return prisma.game.update({
    where: { id: gameId },
    data: { status: "ABANDONED", endedAt: new Date() },
    select: { id: true, status: true },
  });
}

export async function listGamesForUser(userId: string) {
  return prisma.game.findMany({
    where: { players: { some: { userId } } },
    orderBy: { updatedAt: "desc" },
    take: 30,
    select: {
      id: true,
      name: true,
      joinCode: true,
      status: true,
      round: true,
      maxPlayers: true,
      hostId: true,
      updatedAt: true,
      players: {
        orderBy: { seat: "asc" },
        select: { id: true, name: true, initials: true, accent: true, userId: true },
      },
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Reading state                                                              */
/* -------------------------------------------------------------------------- */

/** Full table state, with other players' racks hidden. */
export async function getGameState(gameId: string, userId: string) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      players: { orderBy: { seat: "asc" } },
      tiles: true,
      corporations: { include: { hqTile: true } },
      holdings: true,
      mergers: {
        where: { status: { not: "RESOLVED" } },
        include: { defuncts: { include: { payouts: true, disposals: true } } },
      },
      events: { orderBy: { createdAt: "desc" }, take: 40 },
      result: true,
    },
  });
  if (!game) throw notFound("errors.gameNotFound");

  const me = game.players.find((player) => player.userId === userId);
  if (!me) throw forbidden("errors.notAtThisTable");

  // The open turn carries how many stocks have been bought in this step.
  const openTurn = await prisma.turn.findFirst({
    where: { gameId, endedAt: null },
    orderBy: { number: "desc" },
    select: { number: true, stocksBought: true },
  });

  const boardTiles: EngineTile[] = game.tiles
    .filter((tile) => tile.location === "BOARD")
    .map((tile) => ({
      label: tile.label,
      col: tile.col,
      row: tile.row,
      corporationId: (tile.corporationId as CorpId | null) ?? null,
    }));

  const sizes = new Map<CorpId, number>();
  for (const tile of boardTiles) {
    if (tile.corporationId) {
      sizes.set(tile.corporationId, (sizes.get(tile.corporationId) ?? 0) + 1);
    }
  }

  const heldByCorp = new Map<CorpId, number>();
  for (const holding of game.holdings) {
    const id = holding.corporationId as CorpId;
    heldByCorp.set(id, (heldByCorp.get(id) ?? 0) + holding.shares);
  }

  const activeCorporations = game.corporations
    .filter((row) => row.isActive)
    .map((row) => {
      const id = row.corporationId as CorpId;
      const size = sizes.get(id) ?? 0;
      return {
        id,
        size,
        safe: size >= SAFE_SIZE,
        hqTile: row.hqTile?.label ?? null,
        stocksLeft: STOCK_SUPPLY - (heldByCorp.get(id) ?? 0),
        price: quote(tierOf(id), size)?.price ?? 0,
      };
    })
    .sort((a, b) => b.size - a.size);

  const availableCorporations = game.corporations
    .filter((row) => !row.isActive)
    .map((row) => row.corporationId as CorpId);

  const myHand = game.tiles
    .filter((tile) => tile.location === "HAND" && tile.holderId === me.id)
    .sort((a, b) => a.bagOrder - b.bagOrder)
    .map((tile) => {
      const outcome = classifyPlacement(tile.label, {
        board: boardTiles,
        availableCorporations,
      });
      return {
        label: tile.label,
        effect: outcome.kind,
        corporationId: outcome.survivor ?? null,
        // `absorbed` is the whole connected group after the placement, so its
        // length is the corporation's new size — the existing tiles are in it.
        newSize: outcome.absorbed?.length ?? null,
        foundsWith:
          outcome.kind === "FOUND" ? (outcome.newlyIncorporated ?? null) : null,
        blocked: outcome.kind === "ILLEGAL" ? (outcome.reason ?? null) : null,
      };
    });

  const holdingsByPlayer = new Map<string, Record<string, number>>();
  for (const holding of game.holdings) {
    const bucket = holdingsByPlayer.get(holding.playerId) ?? {};
    bucket[holding.corporationId] = holding.shares;
    holdingsByPlayer.set(holding.playerId, bucket);
  }

  const revealAll = game.openHoldings || game.status === "COMPLETED";

  return {
    game: {
      id: game.id,
      name: game.name,
      joinCode: game.joinCode,
      status: game.status,
      round: game.round,
      phase: game.phase,
      openHoldings: game.openHoldings,
      maxPlayers: game.maxPlayers,
      isHost: game.hostId === userId,
      currentPlayerId: game.currentPlayerId,
      tilesInBag: game.tiles.filter((tile) => tile.location === "BAG").length,
      hasResult: Boolean(game.result),
      turnNumber: openTurn?.number ?? 0,
      stocksBought: openTurn?.stocksBought ?? 0,
    },
    me: {
      playerId: me.id,
      name: me.name,
      money: me.money,
      isBanker: me.isBanker,
      isMyTurn: game.currentPlayerId === me.id,
      hand: myHand,
      setAside: game.tiles
        .filter((tile) => tile.location === "SET_ASIDE" && tile.holderId === me.id)
        .map((tile) => tile.label),
    },
    players: game.players.map((player) => ({
      id: player.id,
      name: player.name,
      initials: player.initials,
      accent: player.accent,
      seat: player.seat,
      isBanker: player.isBanker,
      isMe: player.id === me.id,
      money: revealAll || player.id === me.id ? player.money : null,
      stocks:
        revealAll || player.id === me.id
          ? (holdingsByPlayer.get(player.id) ?? {})
          : null,
      handCount: game.tiles.filter(
        (tile) => tile.location === "HAND" && tile.holderId === player.id,
      ).length,
    })),
    board: game.tiles
      .filter((tile) => tile.location === "BOARD")
      .map((tile) => ({
        label: tile.label,
        corporationId: tile.corporationId,
        isHeadquarters: tile.isHeadquarters,
      })),
    corporations: activeCorporations,
    availableCorporations,
    trayRemaining: Object.fromEntries(
      IN_PLAY_CORPS.map((id) => [id, STOCK_SUPPLY - (heldByCorp.get(id) ?? 0)]),
    ) as Record<CorpId, number>,
    pendingMerger: game.mergers[0]
      ? {
          id: game.mergers[0].id,
          status: game.mergers[0].status,
          survivorId: game.mergers[0].survivorId,
          mergemakerId: game.mergers[0].mergemakerId,
        }
      : null,
    events: game.events.map((event) => ({
      id: event.id,
      kind: event.kind,
      playerName:
        game.players.find((player) => player.id === event.playerId)?.name ?? null,
      messageKey: event.messageKey,
      messageParams: event.messageParams as Record<string, string | number> | null,
      detailKey: event.detailKey,
      detailParams: event.detailParams as Record<string, string | number> | null,
      createdAt: event.createdAt.toISOString(),
    })),
  };
}

export type GameState = Awaited<ReturnType<typeof getGameState>>;

/** Tiles in the caller's rack that would merge two safe corporations. */
export async function getUnplayableTiles(gameId: string, userId: string) {
  const state = await getGameState(gameId, userId);
  const board: EngineTile[] = state.board.map((tile) => ({
    label: tile.label,
    ...parseLabel(tile.label),
    corporationId: (tile.corporationId as CorpId | null) ?? null,
  }));

  return state.me.hand
    .filter((tile) =>
      isUnplayable(tile.label, {
        board,
        availableCorporations: state.availableCorporations,
      }),
    )
    .map((tile) => {
      const outcome = classifyPlacement(tile.label, {
        board,
        availableCorporations: state.availableCorporations,
      });
      const [a, b] = outcome.merging ?? [];
      return {
        label: tile.label,
        params: {
          a: CORPORATIONS.find((corp) => corp.id === a?.corporationId)?.name ?? "",
          aSize: a?.size ?? 0,
          b: CORPORATIONS.find((corp) => corp.id === b?.corporationId)?.name ?? "",
          bSize: b?.size ?? 0,
        },
      };
    });
}

/* -------------------------------------------------------------------------- */
/* Turn actions                                                               */
/* -------------------------------------------------------------------------- */

async function loadTurnContext(tx: Tx, gameId: string, userId: string) {
  const game = await tx.game.findUnique({
    where: { id: gameId },
    include: {
      players: { orderBy: { seat: "asc" } },
      tiles: true,
      corporations: true,
    },
  });
  if (!game) throw notFound("errors.gameNotFound");
  if (game.status !== "IN_PROGRESS") throw conflict("errors.gameNotRunning");

  const me = game.players.find((player) => player.userId === userId);
  if (!me) throw forbidden("errors.notAtThisTable");
  if (game.currentPlayerId !== me.id) throw forbidden("errors.notYourTurn");

  const turn = await tx.turn.findFirst({
    where: { gameId, endedAt: null },
    orderBy: { number: "desc" },
  });
  if (!turn) throw conflict("errors.noOpenTurn");

  const board: EngineTile[] = game.tiles
    .filter((tile) => tile.location === "BOARD")
    .map((tile) => ({
      label: tile.label,
      col: tile.col,
      row: tile.row,
      corporationId: (tile.corporationId as CorpId | null) ?? null,
    }));

  const availableCorporations = game.corporations
    .filter((row) => !row.isActive)
    .map((row) => row.corporationId as CorpId);

  return { game, me, turn, board, availableCorporations };
}

async function logEvent(
  tx: Tx,
  data: {
    gameId: string;
    turnId?: string;
    playerId?: string;
    kind: "place" | "found" | "buy" | "merge" | "bonus" | "draw" | "note";
    messageKey: string;
    messageParams?: Record<string, string | number>;
    detailKey?: string;
    detailParams?: Record<string, string | number>;
  },
) {
  await tx.gameEvent.create({
    data: {
      gameId: data.gameId,
      turnId: data.turnId ?? null,
      playerId: data.playerId ?? null,
      kind: data.kind,
      messageKey: data.messageKey,
      messageParams: data.messageParams ?? undefined,
      detailKey: data.detailKey ?? null,
      detailParams: data.detailParams ?? undefined,
    },
  });
}

export async function placeTile(gameId: string, userId: string, label: string) {
  return prisma.$transaction(async (tx) => {
    const { game, me, turn, board, availableCorporations } = await loadTurnContext(
      tx,
      gameId,
      userId,
    );
    if (game.phase !== "PLACE_TILE") throw conflict("errors.wrongPhase");

    const tile = game.tiles.find((row) => row.label === label);
    if (!tile) throw notFound("errors.tileNotFound");
    if (tile.location !== "HAND" || tile.holderId !== me.id) {
      throw forbidden("errors.tileNotInHand");
    }

    const outcome = classifyPlacement(label, { board, availableCorporations });
    if (outcome.kind === "ILLEGAL") {
      throw conflict(
        outcome.reason === "TWO_SAFE_CORPORATIONS"
          ? "errors.mergesTwoSafeCorps"
          : outcome.reason === "NO_HEADQUARTERS_AVAILABLE"
            ? "errors.noHeadquartersLeft"
            : "errors.spaceOccupied",
      );
    }

    await tx.tile.update({
      where: { id: tile.id },
      data: {
        location: "BOARD",
        holderId: null,
        placedOnTurn: turn.number,
      },
    });
    await tx.turn.update({
      where: { id: turn.id },
      data: { placedTileLabel: label },
    });
    await logEvent(tx, {
      gameId,
      turnId: turn.id,
      playerId: me.id,
      kind: "place",
      messageKey: "game.log.placedTile",
      messageParams: { tile: label },
    });

    if (outcome.kind === "GROW" && outcome.survivor) {
      // The tile and any unincorporated tiles it connects join the corporation.
      await tx.tile.updateMany({
        where: { gameId, label: { in: outcome.absorbed ?? [label] } },
        data: { corporationId: outcome.survivor },
      });
      await logEvent(tx, {
        gameId,
        turnId: turn.id,
        playerId: me.id,
        kind: "place",
        messageKey: "game.log.grewCorp",
        messageParams: {
          corp: CORPORATIONS.find((corp) => corp.id === outcome.survivor)!.name,
          size: (outcome.absorbed ?? [label]).length,
        },
      });
      await advancePhase(tx, gameId, "BUY_STOCKS", turn.id);
      return { outcome: "GROW" as const, survivor: outcome.survivor };
    }

    if (outcome.kind === "FOUND") {
      // The founding step needs a player decision (which banner, which tile
      // carries the headquarters), so the turn waits in PLACE_TILE.
      return {
        outcome: "FOUND" as const,
        newlyIncorporated: outcome.newlyIncorporated ?? [label],
        availableCorporations,
      };
    }

    if (outcome.kind === "MERGE") {
      const merger = await tx.merger.create({
        data: {
          gameId,
          turnNumber: turn.number,
          mergemakerId: me.id,
          triggerTileId: tile.id,
          survivorId: outcome.survivor ?? null,
          status: outcome.survivor ? "AWAITING_PAYOUT" : "AWAITING_SURVIVOR",
          defuncts: outcome.survivor
            ? {
                create: (outcome.defunct ?? []).map((corp, index) => ({
                  corporationId: corp.corporationId,
                  size: corp.size,
                  order: index,
                })),
              }
            : undefined,
        },
        select: { id: true, status: true },
      });

      await tx.game.update({ where: { id: gameId }, data: { phase: "MERGER_PENDING" } });
      await tx.turn.update({ where: { id: turn.id }, data: { phase: "MERGER_PENDING" } });
      await logEvent(tx, {
        gameId,
        turnId: turn.id,
        playerId: me.id,
        kind: "merge",
        messageKey: "game.log.mergerTriggered",
        messageParams: { tile: label },
      });

      return { outcome: "MERGE" as const, mergerId: merger.id, status: merger.status };
    }

    // NOTHING — a lone building.
    await advancePhase(tx, gameId, "BUY_STOCKS", turn.id);
    return { outcome: "NOTHING" as const };
  });
}

export async function foundCorporation(
  gameId: string,
  userId: string,
  input: { tile: string; corporationId: CorpId; hqTile: string },
) {
  return prisma.$transaction(async (tx) => {
    const { game, me, turn, board, availableCorporations } = await loadTurnContext(
      tx,
      gameId,
      userId,
    );
    if (game.phase !== "PLACE_TILE") throw conflict("errors.wrongPhase");
    if (!availableCorporations.includes(input.corporationId)) {
      throw conflict("errors.corporationAlreadyActive");
    }

    const placed = game.tiles.find(
      (row) => row.label === input.tile && row.location === "BOARD",
    );
    if (!placed) throw conflict("errors.tileNotPlaced");

    // Recompute the group so the client cannot claim unrelated tiles.
    const outcome = classifyPlacement(input.tile, {
      board: board.filter((tile) => tile.label !== input.tile),
      availableCorporations,
    });
    const group = outcome.newlyIncorporated ?? [input.tile];
    if (!group.includes(input.hqTile)) throw conflict("errors.hqTileNotInGroup");

    await tx.tile.updateMany({
      where: { gameId, label: { in: group } },
      data: { corporationId: input.corporationId },
    });
    const hqTile = await tx.tile.update({
      where: { gameId_label: { gameId, label: input.hqTile } },
      data: { isHeadquarters: true },
      select: { id: true },
    });

    await tx.gameCorporation.update({
      where: { gameId_corporationId: { gameId, corporationId: input.corporationId } },
      data: {
        isActive: true,
        hqTileId: hqTile.id,
        founderId: me.id,
        foundedOnTurn: turn.number,
        defunctOnTurn: null,
      },
    });

    // Founder's bonus: one free stock, if any are left in the tray.
    const held = await tx.stockHolding.aggregate({
      where: { gameId, corporationId: input.corporationId },
      _sum: { shares: true },
    });
    const trayLeft = STOCK_SUPPLY - (held._sum.shares ?? 0);
    let bonusGiven = false;
    if (trayLeft > 0) {
      await tx.stockHolding.upsert({
        where: {
          playerId_corporationId: {
            playerId: me.id,
            corporationId: input.corporationId,
          },
        },
        create: {
          gameId,
          playerId: me.id,
          corporationId: input.corporationId,
          shares: 1,
        },
        update: { shares: { increment: 1 } },
      });
      bonusGiven = true;
    }

    const corpName = CORPORATIONS.find((corp) => corp.id === input.corporationId)!.name;
    await logEvent(tx, {
      gameId,
      turnId: turn.id,
      playerId: me.id,
      kind: "found",
      messageKey: "game.log.foundedAt",
      messageParams: { corp: corpName, tile: input.hqTile },
      detailKey: bonusGiven ? "game.log.founderBonus" : "game.log.noFounderBonus",
    });

    await advancePhase(tx, gameId, "BUY_STOCKS", turn.id);
    return { corporationId: input.corporationId, founderBonus: bonusGiven, size: group.length };
  });
}

export async function buyStocks(
  gameId: string,
  userId: string,
  input: BuyStocksInput,
) {
  return prisma.$transaction(async (tx) => {
    const { game, me, turn, board } = await loadTurnContext(tx, gameId, userId);
    if (game.phase !== "BUY_STOCKS") throw conflict("errors.wrongPhase");

    const total = input.cart.reduce((sum, item) => sum + item.quantity, 0);
    if (total + turn.stocksBought > MAX_STOCK_PURCHASE) {
      throw conflict("errors.tooManyStocks");
    }

    const sizes = new Map<CorpId, number>();
    for (const tile of board) {
      if (tile.corporationId) {
        sizes.set(tile.corporationId, (sizes.get(tile.corporationId) ?? 0) + 1);
      }
    }

    let cost = 0;
    for (const item of input.cart) {
      const corpState = game.corporations.find(
        (row) => row.corporationId === item.corporationId,
      );
      if (!corpState?.isActive) throw conflict("errors.corporationNotActive");

      const size = sizes.get(item.corporationId) ?? 0;
      const price = quote(tierOf(item.corporationId), size)?.price;
      if (!price) throw conflict("errors.priceUnavailable");

      const held = await tx.stockHolding.aggregate({
        where: { gameId, corporationId: item.corporationId },
        _sum: { shares: true },
      });
      const trayLeft = STOCK_SUPPLY - (held._sum.shares ?? 0);
      if (item.quantity > trayLeft) {
        throw conflict("errors.notEnoughStockInTray", {
          corporation: item.corporationId,
          available: trayLeft,
        });
      }
      cost += price * item.quantity;
    }

    if (cost > me.money) throw conflict("errors.notEnoughMoney");

    for (const item of input.cart) {
      await tx.stockHolding.upsert({
        where: {
          playerId_corporationId: {
            playerId: me.id,
            corporationId: item.corporationId,
          },
        },
        create: {
          gameId,
          playerId: me.id,
          corporationId: item.corporationId,
          shares: item.quantity,
        },
        update: { shares: { increment: item.quantity } },
      });
    }

    await tx.player.update({
      where: { id: me.id },
      data: { money: { decrement: cost } },
    });
    await tx.turn.update({
      where: { id: turn.id },
      data: { stocksBought: { increment: total } },
    });

    await logEvent(tx, {
      gameId,
      turnId: turn.id,
      playerId: me.id,
      kind: "buy",
      messageKey: "game.log.boughtStocks",
      messageParams: {
        summary: input.cart
          .map(
            (item) =>
              `${item.quantity} ${
                CORPORATIONS.find((corp) => corp.id === item.corporationId)!.name
              }`,
          )
          .join(", "),
      },
      detailKey: "game.log.paidBank",
      detailParams: { amount: `$${cost.toLocaleString("en-US")}` },
    });

    await advancePhase(tx, gameId, "DRAW_TILE", turn.id);
    return { spent: cost, stocksBought: turn.stocksBought + total };
  });
}

export async function skipBuying(gameId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const { game, turn } = await loadTurnContext(tx, gameId, userId);
    if (game.phase !== "BUY_STOCKS") throw conflict("errors.wrongPhase");
    await advancePhase(tx, gameId, "DRAW_TILE", turn.id);
    return { skipped: true };
  });
}

/** Set unplayable tiles aside faceup and draw the same number of replacements. */
export async function discardUnplayable(
  gameId: string,
  userId: string,
  labels: string[],
) {
  return prisma.$transaction(async (tx) => {
    const { game, me, turn, board, availableCorporations } = await loadTurnContext(
      tx,
      gameId,
      userId,
    );

    for (const label of labels) {
      const tile = game.tiles.find((row) => row.label === label);
      if (!tile || tile.location !== "HAND" || tile.holderId !== me.id) {
        throw forbidden("errors.tileNotInHand");
      }
      if (!isUnplayable(label, { board, availableCorporations })) {
        throw conflict("errors.tileIsPlayable", { tile: label });
      }
    }

    await tx.tile.updateMany({
      where: { gameId, label: { in: labels } },
      data: { location: "SET_ASIDE" },
    });

    const drawn = await drawTilesInto(tx, gameId, me.id, labels.length);
    await logEvent(tx, {
      gameId,
      turnId: turn.id,
      playerId: me.id,
      kind: "note",
      messageKey: "game.log.setAsideTiles",
      messageParams: { count: labels.length },
      detailKey: "game.log.setAsideDetail",
      detailParams: { count: drawn.length },
    });

    return { setAside: labels, drawn: drawn.length };
  });
}

/** End the turn: refill the rack to six and pass play to the left. */
export async function drawTileAndEndTurn(gameId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const { game, me, turn } = await loadTurnContext(tx, gameId, userId);
    if (game.phase !== "DRAW_TILE") throw conflict("errors.wrongPhase");

    const inHand = game.tiles.filter(
      (tile) => tile.location === "HAND" && tile.holderId === me.id,
    ).length;
    const drawn = await drawTilesInto(tx, gameId, me.id, HAND_SIZE - inHand);

    await logEvent(tx, {
      gameId,
      turnId: turn.id,
      playerId: me.id,
      kind: "draw",
      messageKey: drawn.length ? "game.log.drewTile" : "game.log.bagEmpty",
    });

    await tx.turn.update({
      where: { id: turn.id },
      data: { endedAt: new Date(), phase: "DRAW_TILE" },
    });

    // Play moves to the left: the next seat, wrapping around.
    const seats = game.players.map((player) => player.id);
    const nextPlayerId = seats[(seats.indexOf(me.id) + 1) % seats.length];
    const nextNumber = turn.number + 1;

    await tx.game.update({
      where: { id: gameId },
      data: {
        currentPlayerId: nextPlayerId,
        phase: "PLACE_TILE",
        // Turn 1..n = round 1 for n seats, so the round only ticks over on n+1.
        round: Math.floor((nextNumber - 1) / seats.length) + 1,
      },
    });
    await tx.turn.create({
      data: { gameId, playerId: nextPlayerId, number: nextNumber, phase: "PLACE_TILE" },
    });

    return { drawn: drawn.length, nextPlayerId };
  });
}

async function drawTilesInto(tx: Tx, gameId: string, playerId: string, count: number) {
  if (count <= 0) return [];
  const next = await tx.tile.findMany({
    where: { gameId, location: "BAG" },
    orderBy: { bagOrder: "asc" },
    take: count,
    select: { id: true, label: true },
  });
  if (next.length) {
    await tx.tile.updateMany({
      where: { id: { in: next.map((tile) => tile.id) } },
      data: { location: "HAND", holderId: playerId },
    });
  }
  return next;
}

async function advancePhase(
  tx: Tx,
  gameId: string,
  phase: "PLACE_TILE" | "BUY_STOCKS" | "DRAW_TILE" | "MERGER_PENDING",
  turnId: string,
) {
  await tx.game.update({ where: { id: gameId }, data: { phase } });
  await tx.turn.update({ where: { id: turnId }, data: { phase } });
}
