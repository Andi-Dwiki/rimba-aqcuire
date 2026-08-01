/**
 * The end of the game.
 *
 * Rulebook: a player may announce the end when every active corporation is safe
 * (10+ tiles) or one has thirty-eight or more. Then:
 *   1. Pay primary / secondary / tertiary bonuses for every active corporation.
 *   2. Everyone sells all stock back to the bank at the board price. Stock in a
 *      corporation that is not on the board is worth nothing.
 *   3. The player with the most money wins.
 */
import { CORPORATIONS, GAME_END_SIZE, SAFE_SIZE, type CorpId } from "@/lib/corporations";
import { quote } from "@/lib/price-chart";
import { prisma } from "@/lib/prisma";
import { conflict, forbidden, notFound } from "@/lib/server/errors";
import { distributeBonuses } from "@/lib/server/engine/bonuses";

function tierOf(id: CorpId) {
  return CORPORATIONS.find((corp) => corp.id === id)!.tier;
}

async function loadForScoring(gameId: string, userId: string) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      players: { orderBy: { seat: "asc" } },
      tiles: true,
      corporations: true,
      holdings: true,
      mergers: { where: { status: { not: "RESOLVED" } } },
    },
  });
  if (!game) throw notFound("errors.gameNotFound");
  const me = game.players.find((player) => player.userId === userId);
  if (!me) throw forbidden("errors.notAtThisTable");
  return { game, me };
}

/** Sizes of the corporations currently on the board. */
function boardSizes(tiles: { location: string; corporationId: string | null }[]) {
  const sizes = new Map<CorpId, number>();
  for (const tile of tiles) {
    if (tile.location === "BOARD" && tile.corporationId) {
      const id = tile.corporationId as CorpId;
      sizes.set(id, (sizes.get(id) ?? 0) + 1);
    }
  }
  return sizes;
}

export async function endGameConditions(gameId: string, userId: string) {
  const { game, me } = await loadForScoring(gameId, userId);
  const sizes = boardSizes(game.tiles);
  const active = game.corporations.filter((row) => row.isActive);

  const largest = active.reduce(
    (max, row) => Math.max(max, sizes.get(row.corporationId as CorpId) ?? 0),
    0,
  );
  const allSafe =
    active.length > 0 &&
    active.every((row) => (sizes.get(row.corporationId as CorpId) ?? 0) >= SAFE_SIZE);

  return {
    allSafe,
    largest,
    safeSize: SAFE_SIZE,
    endSize: GAME_END_SIZE,
    canEnd: allSafe || largest >= GAME_END_SIZE,
    isMyTurn: game.currentPlayerId === me.id,
    alreadyCompleted: game.status === "COMPLETED",
  };
}

/** Announce the end, pay everything out and freeze the scores. */
export async function announceEndGame(gameId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      include: {
        players: { orderBy: { seat: "asc" } },
        tiles: true,
        corporations: true,
        holdings: true,
        mergers: { where: { status: { not: "RESOLVED" } } },
      },
    });
    if (!game) throw notFound("errors.gameNotFound");
    const me = game.players.find((player) => player.userId === userId);
    if (!me) throw forbidden("errors.notAtThisTable");
    if (game.status !== "IN_PROGRESS") throw conflict("errors.gameNotRunning");
    if (game.mergers.length > 0) throw conflict("errors.resolveMergerFirst");
    if (game.currentPlayerId !== me.id) throw forbidden("errors.notYourTurn");

    const sizes = boardSizes(game.tiles);
    const active = game.corporations.filter((row) => row.isActive);
    const largest = active.reduce(
      (max, row) => Math.max(max, sizes.get(row.corporationId as CorpId) ?? 0),
      0,
    );
    const allSafe =
      active.length > 0 &&
      active.every((row) => (sizes.get(row.corporationId as CorpId) ?? 0) >= SAFE_SIZE);
    if (!allSafe && largest < GAME_END_SIZE) throw conflict("errors.cannotEndYet");

    const result = await tx.gameResult.create({
      data: {
        gameId,
        reason: allSafe ? "ALL_SAFE" : "LARGEST_CORPORATION",
        largestCorporationSize: largest,
      },
      select: { id: true },
    });

    // 1. Stockholder bonuses for every active corporation.
    const bonusTotals = new Map<string, number>();
    for (const row of active) {
      const corporationId = row.corporationId as CorpId;
      const size = sizes.get(corporationId) ?? 0;
      const holders = game.holdings
        .filter((h) => h.corporationId === corporationId && h.shares > 0)
        .map((h) => ({ playerId: h.playerId, shares: h.shares }));

      for (const award of distributeBonuses(tierOf(corporationId), size, holders)) {
        await tx.endgamePayout.create({
          data: {
            resultId: result.id,
            corporationId,
            playerId: award.playerId,
            rank: award.rank,
            shares: award.shares,
            amount: award.amount,
            tied: award.tied,
            corporationSize: size,
          },
        });
        bonusTotals.set(
          award.playerId,
          (bonusTotals.get(award.playerId) ?? 0) + award.amount,
        );
      }
    }

    // 2. Sell every share back to the bank; defunct stock is worthless.
    const saleTotals = new Map<string, number>();
    for (const holding of game.holdings) {
      if (holding.shares <= 0) continue;
      const corporationId = holding.corporationId as CorpId;
      const isActive = active.some((row) => row.corporationId === corporationId);
      const price = isActive
        ? (quote(tierOf(corporationId), sizes.get(corporationId) ?? 0)?.price ?? 0)
        : 0;
      saleTotals.set(
        holding.playerId,
        (saleTotals.get(holding.playerId) ?? 0) + price * holding.shares,
      );
    }

    // 3. Final tally.
    const rows = game.players.map((player) => {
      const bonus = bonusTotals.get(player.id) ?? 0;
      const sales = saleTotals.get(player.id) ?? 0;
      return {
        playerId: player.id,
        cash: player.money,
        bonusTotal: bonus,
        salesTotal: sales,
        total: player.money + bonus + sales,
      };
    });
    rows.sort((a, b) => b.total - a.total);

    for (const [index, row] of rows.entries()) {
      await tx.playerScore.create({
        data: {
          resultId: result.id,
          playerId: row.playerId,
          cash: row.cash,
          bonusTotal: row.bonusTotal,
          salesTotal: row.salesTotal,
          total: row.total,
          rank: index + 1,
        },
      });
      await tx.player.update({
        where: { id: row.playerId },
        data: { money: row.total },
      });
    }

    await tx.game.update({
      where: { id: gameId },
      data: {
        status: "COMPLETED",
        endedAt: new Date(),
        endAnnouncedById: me.id,
        currentPlayerId: null,
      },
    });
    await tx.turn.updateMany({
      where: { gameId, endedAt: null },
      data: { endedAt: new Date() },
    });

    const winner = game.players.find((player) => player.id === rows[0].playerId);
    await tx.gameEvent.create({
      data: {
        gameId,
        playerId: me.id,
        kind: "note",
        messageKey: "game.log.gameEnded",
        messageParams: { name: me.name },
        detailKey: "game.log.gameEndedDetail",
        detailParams: {
          winner: winner?.name ?? "",
          amount: `$${rows[0].total.toLocaleString("en-US")}`,
        },
      },
    });

    return { resultId: result.id, winnerId: rows[0].playerId };
  });
}

/** Everything the final scoring screen renders. */
export async function getGameResult(gameId: string, userId: string) {
  const { game, me } = await loadForScoring(gameId, userId);

  const result = await prisma.gameResult.findUnique({
    where: { gameId },
    include: {
      scores: { orderBy: { rank: "asc" } },
      payouts: true,
    },
  });
  if (!result) throw notFound("errors.noResultYet");

  const sizes = boardSizes(game.tiles);
  const announcer = game.players.find(
    (player) => player.id === game.endAnnouncedById,
  );

  // Which corporations were paid out, and the sale price each stock fetched.
  const corporations = [
    ...new Set(result.payouts.map((payout) => payout.corporationId)),
  ]
    .map((corporationId) => {
      const size =
        result.payouts.find((p) => p.corporationId === corporationId)
          ?.corporationSize ?? 0;
      return {
        id: corporationId as CorpId,
        size,
        price: quote(tierOf(corporationId as CorpId), size)?.price ?? 0,
        payouts: result.payouts
          .filter((payout) => payout.corporationId === corporationId)
          .map((payout) => ({
            playerId: payout.playerId,
            rank: payout.rank,
            shares: payout.shares,
            amount: payout.amount,
            tied: payout.tied,
          }))
          .sort((a, b) => b.amount - a.amount),
      };
    })
    .sort((a, b) => b.size - a.size);

  const paidCorpIds = new Set(corporations.map((corp) => corp.id));
  const worthless = [
    ...new Set(game.holdings.map((holding) => holding.corporationId)),
  ].filter((id) => !paidCorpIds.has(id as CorpId)) as CorpId[];

  return {
    game: {
      id: game.id,
      name: game.name,
      round: game.round,
      endedAt: game.endedAt?.toISOString() ?? null,
    },
    result: {
      reason: result.reason as "ALL_SAFE" | "LARGEST_CORPORATION",
      largestCorporationSize: result.largestCorporationSize,
      announcedBy: announcer?.name ?? null,
    },
    players: game.players.map((player) => ({
      id: player.id,
      name: player.name,
      initials: player.initials,
      accent: player.accent,
    })),
    scores: result.scores.map((score) => ({
      playerId: score.playerId,
      cash: score.cash,
      bonusTotal: score.bonusTotal,
      salesTotal: score.salesTotal,
      total: score.total,
      rank: score.rank,
    })),
    corporations,
    /** Stock still held in corporations that left the board — worth nothing. */
    worthless,
    holdings: game.holdings
      .filter((holding) => holding.shares > 0)
      .map((holding) => ({
        playerId: holding.playerId,
        corporationId: holding.corporationId as CorpId,
        shares: holding.shares,
      })),
    board: game.tiles
      .filter((tile) => tile.location === "BOARD")
      .map((tile) => ({
        label: tile.label,
        corporationId: tile.corporationId,
        isHeadquarters: tile.isHeadquarters,
      })),
    sizes: Object.fromEntries(sizes) as Partial<Record<CorpId, number>>,
    me: { playerId: me.id },
  };
}

export type GameResultView = Awaited<ReturnType<typeof getGameResult>>;
