/**
 * Merger resolution — the step that used to leave a game stuck in
 * MERGER_PENDING.
 *
 * Rulebook order:
 *   1. Count both corporations, excluding the merging tile.
 *   2. If sizes tie, the mergemaker picks the survivor.
 *   3. Pay primary / secondary / tertiary bonuses for each defunct corporation.
 *   4. Starting with the mergemaker and moving clockwise, every holder of
 *      defunct stock keeps it, sells it at the info card price, or trades two
 *      defunct shares for one share of the survivor.
 *   5. The defunct tiles (and the merging tile) join the survivor, and the
 *      defunct headquarters returns to the tray.
 *
 * Bonuses for several defunct corporations are paid together: each is computed
 * from its own pre-merger size, so paying them in one step is arithmetically
 * identical to paying them one at a time. Stock disposal still runs one defunct
 * corporation at a time, largest first.
 */
import type { Prisma, PrismaClient } from "@prisma/client";

import { CORPORATIONS, STOCK_SUPPLY, type CorpId } from "@/lib/corporations";
import { quote } from "@/lib/price-chart";
import { prisma } from "@/lib/prisma";
import { conflict, forbidden, notFound } from "@/lib/server/errors";
import { connectedGroup, toMap, type EngineTile } from "@/lib/server/engine/board-graph";
import { distributeBonuses } from "@/lib/server/engine/bonuses";

type Tx = Prisma.TransactionClient | PrismaClient;

function tierOf(id: CorpId) {
  return CORPORATIONS.find((corp) => corp.id === id)!.tier;
}
function nameOf(id: string) {
  return CORPORATIONS.find((corp) => corp.id === id)?.name ?? id;
}

async function logEvent(
  tx: Tx,
  data: {
    gameId: string;
    playerId?: string;
    kind: "merge" | "bonus" | "note";
    messageKey: string;
    messageParams?: Record<string, string | number>;
    detailKey?: string;
    detailParams?: Record<string, string | number>;
  },
) {
  await tx.gameEvent.create({
    data: {
      gameId: data.gameId,
      playerId: data.playerId ?? null,
      kind: data.kind,
      messageKey: data.messageKey,
      messageParams: data.messageParams ?? undefined,
      detailKey: data.detailKey ?? null,
      detailParams: data.detailParams ?? undefined,
    },
  });
}

async function loadMerger(tx: Tx, gameId: string, userId: string) {
  const game = await tx.game.findUnique({
    where: { id: gameId },
    include: {
      players: { orderBy: { seat: "asc" } },
      tiles: true,
      corporations: true,
      holdings: true,
      mergers: {
        where: { status: { not: "RESOLVED" } },
        include: {
          triggerTile: true,
          defuncts: {
            orderBy: { order: "asc" },
            include: { payouts: true, disposals: true },
          },
        },
      },
    },
  });
  if (!game) throw notFound("errors.gameNotFound");

  const me = game.players.find((player) => player.userId === userId);
  if (!me) throw forbidden("errors.notAtThisTable");

  const merger = game.mergers[0];
  if (!merger) throw notFound("errors.noPendingMerger");

  return { game, me, merger };
}

/** Seat order starting at the mergemaker and moving to the left. */
function disposalOrder(
  players: { id: string; seat: number }[],
  mergemakerId: string,
): string[] {
  const seats = [...players].sort((a, b) => a.seat - b.seat);
  const start = seats.findIndex((player) => player.id === mergemakerId);
  return seats.map((_, i) => seats[(start + i) % seats.length].id);
}

/** Everything the merger screen renders. */
export async function getMergerState(gameId: string, userId: string) {
  const { game, me, merger } = await loadMerger(prisma, gameId, userId);

  const sizes = new Map<string, number>();
  for (const tile of game.tiles) {
    if (tile.location === "BOARD" && tile.corporationId) {
      sizes.set(tile.corporationId, (sizes.get(tile.corporationId) ?? 0) + 1);
    }
  }

  const heldByCorp = new Map<string, number>();
  for (const holding of game.holdings) {
    heldByCorp.set(
      holding.corporationId,
      (heldByCorp.get(holding.corporationId) ?? 0) + holding.shares,
    );
  }

  const order = disposalOrder(game.players, merger.mergemakerId);
  const survivorSize = merger.survivorId ? (sizes.get(merger.survivorId) ?? 0) : 0;

  const defuncts = merger.defuncts.map((defunct) => {
    const q = quote(tierOf(defunct.corporationId as CorpId), defunct.size);
    const holders = game.holdings
      .filter((h) => h.corporationId === defunct.corporationId && h.shares > 0)
      .map((h) => ({ playerId: h.playerId, shares: h.shares }));

    const awards = distributeBonuses(
      tierOf(defunct.corporationId as CorpId),
      defunct.size,
      holders,
    );

    const done = new Set(defunct.disposals.map((d) => d.playerId));
    const pendingHolders = order.filter(
      (playerId) =>
        !done.has(playerId) && holders.some((h) => h.playerId === playerId),
    );

    return {
      id: defunct.id,
      corporationId: defunct.corporationId as CorpId,
      size: defunct.size,
      order: defunct.order,
      resolved: defunct.resolved,
      sellPrice: q?.price ?? 0,
      shareholders: order
        .map((playerId) => {
          const holder = holders.find((h) => h.playerId === playerId);
          const award = awards.find((a) => a.playerId === playerId);
          const paid = defunct.payouts.find((p) => p.playerId === playerId);
          const disposal = defunct.disposals.find((d) => d.playerId === playerId);
          return {
            playerId,
            shares: holder?.shares ?? 0,
            rank: (paid?.rank ?? award?.rank ?? null) as
              | "PRIMARY"
              | "SECONDARY"
              | "TERTIARY"
              | null,
            bonus: paid?.amount ?? award?.amount ?? 0,
            tied: paid?.tied ?? award?.tied ?? false,
            disposal: disposal
              ? { keep: disposal.keep, sell: disposal.sell, trade: disposal.trade }
              : null,
          };
        })
        .filter((row) => row.shares > 0 || row.bonus > 0),
      /** Whose turn it is to keep / sell / trade. */
      nextDisposerId: pendingHolders[0] ?? null,
    };
  });

  const activeDefunct = defuncts.find((d) => !d.resolved) ?? null;

  return {
    game: {
      id: game.id,
      name: game.name,
      phase: game.phase,
      openHoldings: game.openHoldings,
    },
    merger: {
      id: merger.id,
      status: merger.status,
      triggerTile: merger.triggerTile.label,
      mergemakerId: merger.mergemakerId,
      isMergemaker: merger.mergemakerId === me.id,
      survivorId: merger.survivorId as CorpId | null,
      survivorSize,
      survivorPrice: merger.survivorId
        ? (quote(tierOf(merger.survivorId as CorpId), survivorSize)?.price ?? 0)
        : 0,
      survivorStockLeft: merger.survivorId
        ? STOCK_SUPPLY - (heldByCorp.get(merger.survivorId) ?? 0)
        : 0,
      /** Candidates when two corporations tied for largest. */
      survivorChoices: (merger.status === "AWAITING_SURVIVOR"
        ? merger.defuncts.map((d) => d.corporationId)
        : []) as CorpId[],
    },
    me: { playerId: me.id, name: me.name, money: me.money },
    players: game.players.map((player) => ({
      id: player.id,
      name: player.name,
      initials: player.initials,
      accent: player.accent,
      isMe: player.id === me.id,
    })),
    defuncts,
    activeDefunctId: activeDefunct?.id ?? null,
    board: game.tiles
      .filter((tile) => tile.location === "BOARD")
      .map((tile) => ({
        label: tile.label,
        corporationId: tile.corporationId,
        isHeadquarters: tile.isHeadquarters,
      })),
    /** True when the tiles have been merged and play can continue. */
    finished: merger.status === "RESOLVED",
  };
}

export type MergerState = Awaited<ReturnType<typeof getMergerState>>;

/**
 * Tie for largest: the mergemaker names the survivor. The remaining merging
 * corporations become the defunct list.
 */
export async function chooseSurvivor(
  gameId: string,
  userId: string,
  survivorId: CorpId,
) {
  return prisma.$transaction(async (tx) => {
    const { game, me, merger } = await loadMerger(tx, gameId, userId);
    if (merger.status !== "AWAITING_SURVIVOR") throw conflict("errors.wrongMergerStep");
    if (merger.mergemakerId !== me.id) throw forbidden("errors.mergemakerOnly");

    // Recompute the merging corporations from the board so the client cannot
    // nominate an unrelated corporation.
    const boardTiles: EngineTile[] = game.tiles
      .filter((tile) => tile.location === "BOARD")
      .map((tile) => ({
        label: tile.label,
        col: tile.col,
        row: tile.row,
        corporationId: tile.corporationId as CorpId | null,
      }));
    const group = connectedGroup(
      merger.triggerTile.label,
      toMap(boardTiles.filter((tile) => tile.label !== merger.triggerTile.label)),
      [merger.triggerTile.label],
    );
    const merging = [
      ...new Set(
        [...group]
          .map((label) => boardTiles.find((tile) => tile.label === label)?.corporationId)
          .filter((id): id is CorpId => Boolean(id)),
      ),
    ];
    if (!merging.includes(survivorId)) throw conflict("errors.notAMergingCorporation");

    const sizes = new Map<CorpId, number>();
    for (const tile of boardTiles) {
      if (tile.corporationId) {
        sizes.set(tile.corporationId, (sizes.get(tile.corporationId) ?? 0) + 1);
      }
    }

    const defuncts = merging
      .filter((id) => id !== survivorId)
      .map((id) => ({ corporationId: id, size: sizes.get(id) ?? 0 }))
      .sort((a, b) => b.size - a.size);

    await tx.merger.update({
      where: { id: merger.id },
      data: {
        survivorId,
        status: "AWAITING_PAYOUT",
        defuncts: {
          create: defuncts.map((defunct, index) => ({
            corporationId: defunct.corporationId,
            size: defunct.size,
            order: index,
          })),
        },
      },
    });

    await logEvent(tx, {
      gameId,
      playerId: me.id,
      kind: "merge",
      messageKey: "game.log.survivorChosen",
      messageParams: { corp: nameOf(survivorId) },
    });

    return { survivorId, defuncts: defuncts.length };
  });
}

/** Pay the stockholder bonuses for every defunct corporation in this merger. */
export async function payMergerBonuses(gameId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const { game, me, merger } = await loadMerger(tx, gameId, userId);
    if (merger.status !== "AWAITING_PAYOUT") throw conflict("errors.wrongMergerStep");
    if (merger.mergemakerId !== me.id) throw forbidden("errors.mergemakerOnly");

    let total = 0;
    for (const defunct of merger.defuncts) {
      const holders = game.holdings
        .filter((h) => h.corporationId === defunct.corporationId && h.shares > 0)
        .map((h) => ({ playerId: h.playerId, shares: h.shares }));

      const awards = distributeBonuses(
        tierOf(defunct.corporationId as CorpId),
        defunct.size,
        holders,
      );

      for (const award of awards) {
        await tx.mergerPayout.create({
          data: {
            defunctId: defunct.id,
            playerId: award.playerId,
            rank: award.rank,
            shares: award.shares,
            amount: award.amount,
            tied: award.tied,
          },
        });
        await tx.player.update({
          where: { id: award.playerId },
          data: { money: { increment: award.amount } },
        });
        total += award.amount;

        const player = game.players.find((p) => p.id === award.playerId);
        await logEvent(tx, {
          gameId,
          playerId: award.playerId,
          kind: "bonus",
          messageKey: `game.log.bonus${award.rank}`,
          messageParams: { name: player?.name ?? "", corp: nameOf(defunct.corporationId) },
          detailKey: "game.log.bonusAmount",
          detailParams: { amount: `$${award.amount.toLocaleString("en-US")}` },
        });
      }
    }

    await tx.merger.update({
      where: { id: merger.id },
      data: { status: "AWAITING_DISPOSAL" },
    });

    // Nobody held stock in any defunct corporation — nothing to dispose of.
    const anyShares = merger.defuncts.some((defunct) =>
      game.holdings.some(
        (h) => h.corporationId === defunct.corporationId && h.shares > 0,
      ),
    );
    if (!anyShares) await completeMerger(tx, gameId, merger.id);

    return { paid: total, resolved: !anyShares };
  });
}

/** Keep / sell / trade one player's holding in the defunct corporation. */
export async function disposeDefunctStock(
  gameId: string,
  userId: string,
  input: { defunctId: string; keep: number; sell: number; trade: number },
) {
  return prisma.$transaction(async (tx) => {
    const { game, me, merger } = await loadMerger(tx, gameId, userId);
    if (merger.status !== "AWAITING_DISPOSAL") throw conflict("errors.wrongMergerStep");
    if (!merger.survivorId) throw conflict("errors.noSurvivorChosen");

    const defunct = merger.defuncts.find((row) => row.id === input.defunctId);
    if (!defunct) throw notFound("errors.defunctNotFound");
    if (defunct.resolved) throw conflict("errors.defunctAlreadyResolved");

    // Largest defunct corporation first.
    const firstOpen = merger.defuncts.find((row) => !row.resolved);
    if (firstOpen && firstOpen.id !== defunct.id) {
      throw conflict("errors.resolveLargestFirst");
    }

    const order = disposalOrder(game.players, merger.mergemakerId);
    const done = new Set(defunct.disposals.map((d) => d.playerId));
    const holders = game.holdings.filter(
      (h) => h.corporationId === defunct.corporationId && h.shares > 0,
    );
    const next = order.find(
      (playerId) =>
        !done.has(playerId) && holders.some((h) => h.playerId === playerId),
    );
    if (next !== me.id) throw forbidden("errors.notYourDisposalTurn");

    const holding = holders.find((h) => h.playerId === me.id)!;
    const { keep, sell, trade } = input;
    if (keep + sell + trade !== holding.shares) {
      throw conflict("errors.disposalMustCoverAllShares", {
        shares: holding.shares,
      });
    }
    if (trade % 2 !== 0) throw conflict("errors.tradeInPairs");

    const price = quote(tierOf(defunct.corporationId as CorpId), defunct.size)?.price ?? 0;
    const received = trade / 2;

    if (received > 0) {
      const survivorHeld = game.holdings
        .filter((h) => h.corporationId === merger.survivorId)
        .reduce((sum, h) => sum + h.shares, 0);
      if (received > STOCK_SUPPLY - survivorHeld) {
        throw conflict("errors.notEnoughStockInTray", {
          corporation: merger.survivorId,
          available: STOCK_SUPPLY - survivorHeld,
        });
      }
    }

    // Remove everything except what is kept.
    await tx.stockHolding.update({
      where: {
        playerId_corporationId: {
          playerId: me.id,
          corporationId: defunct.corporationId,
        },
      },
      data: { shares: keep },
    });

    if (sell > 0) {
      await tx.player.update({
        where: { id: me.id },
        data: { money: { increment: sell * price } },
      });
    }

    if (received > 0) {
      await tx.stockHolding.upsert({
        where: {
          playerId_corporationId: {
            playerId: me.id,
            corporationId: merger.survivorId,
          },
        },
        create: {
          gameId,
          playerId: me.id,
          corporationId: merger.survivorId,
          shares: received,
        },
        update: { shares: { increment: received } },
      });
    }

    await tx.stockDisposal.create({
      data: { defunctId: defunct.id, playerId: me.id, keep, sell, trade },
    });

    await logEvent(tx, {
      gameId,
      playerId: me.id,
      kind: "merge",
      messageKey: "game.log.disposedStock",
      messageParams: { corp: nameOf(defunct.corporationId) },
      detailKey: "game.log.disposedDetail",
      detailParams: {
        keep,
        sell,
        trade: received,
        amount: `$${(sell * price).toLocaleString("en-US")}`,
      },
    });

    // Everyone holding this corporation has now decided?
    const remaining = order.filter(
      (playerId) =>
        playerId !== me.id &&
        !done.has(playerId) &&
        holders.some((h) => h.playerId === playerId),
    );
    if (remaining.length === 0) {
      await tx.mergerDefunct.update({
        where: { id: defunct.id },
        data: { resolved: true },
      });
      const stillOpen = merger.defuncts.filter(
        (row) => row.id !== defunct.id && !row.resolved,
      );
      if (stillOpen.length === 0) await completeMerger(tx, gameId, merger.id);
    }

    return {
      keep,
      sell,
      trade: received,
      cash: sell * price,
      defunctResolved: remaining.length === 0,
    };
  });
}

/**
 * Absorb the defunct tiles into the survivor, return the defunct headquarters
 * to the tray and let the turn continue at "buy stocks".
 */
async function completeMerger(tx: Tx, gameId: string, mergerId: string) {
  const merger = await tx.merger.findUnique({
    where: { id: mergerId },
    include: { defuncts: true, triggerTile: true },
  });
  if (!merger?.survivorId) return;

  const tiles = await tx.tile.findMany({ where: { gameId, location: "BOARD" } });
  const board: EngineTile[] = tiles.map((tile) => ({
    label: tile.label,
    col: tile.col,
    row: tile.row,
    corporationId: tile.corporationId as CorpId | null,
  }));

  // Everything orthogonally connected to the merging tile joins the survivor,
  // including any unincorporated tiles caught in the middle.
  const group = connectedGroup(merger.triggerTile.label, toMap(board), [
    merger.triggerTile.label,
  ]);

  // Clear the defunct headquarters *before* the tiles change owner — afterwards
  // they belong to the survivor and a `corporationId` filter no longer matches,
  // which would leave two headquarters buildings on one corporation.
  const defunctIds = merger.defuncts.map((defunct) => defunct.corporationId);
  await tx.tile.updateMany({
    where: { gameId, corporationId: { in: defunctIds }, isHeadquarters: true },
    data: { isHeadquarters: false },
  });

  await tx.tile.updateMany({
    where: { gameId, label: { in: [...group] } },
    data: { corporationId: merger.survivorId },
  });

  for (const defunct of merger.defuncts) {
    await tx.gameCorporation.update({
      where: {
        gameId_corporationId: { gameId, corporationId: defunct.corporationId },
      },
      data: {
        isActive: false,
        hqTileId: null,
        defunctOnTurn: merger.turnNumber,
      },
    });
  }

  await tx.merger.update({
    where: { id: mergerId },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });

  const newSize = await tx.tile.count({
    where: { gameId, location: "BOARD", corporationId: merger.survivorId },
  });

  await logEvent(tx, {
    gameId,
    kind: "merge",
    messageKey: "game.log.mergerComplete",
    messageParams: {
      corp: nameOf(merger.survivorId),
      size: newSize,
    },
  });

  // The mergemaker's turn resumes at step 2.
  await tx.game.update({ where: { id: gameId }, data: { phase: "BUY_STOCKS" } });
  const turn = await tx.turn.findFirst({
    where: { gameId, endedAt: null },
    orderBy: { number: "desc" },
  });
  if (turn) {
    await tx.turn.update({ where: { id: turn.id }, data: { phase: "BUY_STOCKS" } });
  }
}
