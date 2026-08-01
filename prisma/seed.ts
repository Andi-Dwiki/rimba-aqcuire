/**
 * Seeds:
 *   1. Reference data — the seven corporations, four spare banners and the
 *      eleven info-card rows (idempotent upserts).
 *   2. Four demo accounts and one in-progress game that reproduces the sample
 *      table the UI was designed against (Liz's turn, round 7, Roam safe).
 *
 * Run with: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { ALL_TILES, parseLabelSafe } from "../lib/seed-helpers";
import {
  LIVE_BOARD,
  LIVE_CORPS,
  PLAYERS,
  ACTIVITY_LOG,
} from "../lib/_dummy-data-backup";
import { CORPORATIONS, SPARE_BANNERS } from "../lib/corporations";
import { INFO_CARD } from "../lib/price-chart";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "acquire123";

async function seedReference() {
  for (const [index, corp] of CORPORATIONS.entries()) {
    await prisma.corporation.upsert({
      where: { id: corp.id },
      create: {
        id: corp.id,
        name: corp.name,
        tier: corp.tier,
        color: corp.color,
        ink: corp.ink,
        stockSupply: corp.stockSupply,
        isSpare: false,
        sortOrder: index,
      },
      update: {
        name: corp.name,
        tier: corp.tier,
        color: corp.color,
        ink: corp.ink,
        stockSupply: corp.stockSupply,
        sortOrder: index,
      },
    });
  }

  for (const [index, banner] of SPARE_BANNERS.entries()) {
    const id = banner.name.toLowerCase();
    await prisma.corporation.upsert({
      where: { id },
      create: {
        id,
        name: banner.name,
        tier: 1,
        color: banner.color,
        ink: "#FFFFFF",
        stockSupply: 0,
        isSpare: true,
        sortOrder: 100 + index,
      },
      update: { color: banner.color, sortOrder: 100 + index },
    });
  }

  for (const [index, row] of INFO_CARD.entries()) {
    const band = (tier: 1 | 2 | 3) => {
      const value = row.sizes[tier];
      if (!value) return { min: null, max: null };
      const [min, max] = value;
      return { min, max: Number.isFinite(max) ? max : null };
    };
    const t1 = band(1);
    const t2 = band(2);
    const t3 = band(3);

    await prisma.priceChartRow.upsert({
      where: { id: index },
      create: {
        id: index,
        pricePerStock: row.price,
        primaryBonus: row.primary,
        secondaryBonus: row.secondary,
        tertiaryBonus: row.tertiary,
        tier1Min: t1.min,
        tier1Max: t1.max,
        tier2Min: t2.min,
        tier2Max: t2.max,
        tier3Min: t3.min,
        tier3Max: t3.max,
      },
      update: {},
    });
  }

  console.log(
    `✓ reference: ${CORPORATIONS.length} corporations, ${SPARE_BANNERS.length} spare banners, ${INFO_CARD.length} info-card rows`,
  );
}

async function seedDemoGame() {
  const existing = await prisma.game.findUnique({
    where: { joinCode: "SAXON1" },
    select: { id: true },
  });
  if (existing) {
    console.log("• demo game SAXON1 already present — skipping");
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const users = await Promise.all(
    PLAYERS.map((player) =>
      prisma.user.upsert({
        where: { email: `${player.id}@saxon.city` },
        create: {
          email: `${player.id}@saxon.city`,
          name: player.name,
          passwordHash,
        },
        update: {},
        select: { id: true, name: true },
      }),
    ),
  );

  const game = await prisma.game.create({
    data: {
      name: "Saxon City demo",
      joinCode: "SAXON1",
      status: "IN_PROGRESS",
      hostId: users[0].id,
      openHoldings: true,
      maxPlayers: PLAYERS.length,
      round: 7,
      phase: "PLACE_TILE",
      shuffleSeed: "saxon-city-demo-seed",
      startedAt: new Date(),
      players: {
        create: PLAYERS.map((player, index) => ({
          userId: users[index].id,
          name: player.name,
          initials: player.initials,
          accent: player.accent,
          seat: index,
          isBanker: Boolean(player.isBanker),
          money: player.money,
        })),
      },
    },
    include: { players: { orderBy: { seat: "asc" } } },
  });

  const seatOf = new Map(game.players.map((player) => [player.name, player]));
  const boardEntries = Object.values(LIVE_BOARD);
  const handLabels = new Map<string, string>();
  PLAYERS.forEach((player) => {
    for (const label of player.hand ?? []) handLabels.set(label, player.name);
  });

  // A tile can only be in one place: fail loudly rather than quietly shrinking a rack.
  const clash = [...handLabels.keys()].filter((label) =>
    boardEntries.some((tile) => tile.id === label),
  );
  if (clash.length) {
    throw new Error(
      `Sample data puts these tiles on the board and in a rack: ${clash.join(", ")}`,
    );
  }

  // Bag order: board tiles first (already drawn), then hands, then the rest.
  let order = 0;
  await prisma.tile.createMany({
    data: ALL_TILES.map((label) => {
      const { col, row } = parseLabelSafe(label);
      const onBoard = boardEntries.find((tile) => tile.id === label);
      const handOwner = handLabels.get(label);
      const holder = handOwner ? seatOf.get(handOwner) : undefined;
      return {
        gameId: game.id,
        label,
        col,
        row,
        bagOrder: order++,
        location: onBoard
          ? ("BOARD" as const)
          : holder
            ? ("HAND" as const)
            : ("BAG" as const),
        holderId: holder?.id ?? null,
        corporationId:
          onBoard && onBoard.owner !== "unincorporated" ? onBoard.owner : null,
        isHeadquarters: Boolean(onBoard?.hq),
        placedOnTurn: onBoard ? 1 : null,
      };
    }),
  });

  // Per-game corporation rows; the five founded ones are active.
  for (const corp of CORPORATIONS) {
    const standing = LIVE_CORPS.find((row) => row.id === corp.id);
    const hqTile = standing
      ? await prisma.tile.findUnique({
          where: { gameId_label: { gameId: game.id, label: standing.hq } },
          select: { id: true },
        })
      : null;

    await prisma.gameCorporation.create({
      data: {
        gameId: game.id,
        corporationId: corp.id,
        isActive: Boolean(standing),
        hqTileId: hqTile?.id ?? null,
        foundedOnTurn: standing ? 1 : null,
      },
    });
  }

  for (const player of PLAYERS) {
    const seat = seatOf.get(player.name)!;
    for (const [corporationId, shares] of Object.entries(player.stocks)) {
      if (!shares) continue;
      await prisma.stockHolding.create({
        data: { gameId: game.id, playerId: seat.id, corporationId, shares },
      });
    }
  }

  const liz = seatOf.get("Liz")!;
  await prisma.game.update({
    where: { id: game.id },
    data: { currentPlayerId: liz.id },
  });
  // Round 7 with four seats means turns 25–28; Liz sits at seat 0, so turn 25.
  await prisma.turn.create({
    data: { gameId: game.id, playerId: liz.id, number: 25, phase: "PLACE_TILE" },
  });

  // Replay the sample activity feed, oldest first so createdAt sorts correctly.
  const log = [...ACTIVITY_LOG].reverse();
  for (const [index, entry] of log.entries()) {
    await prisma.gameEvent.create({
      data: {
        gameId: game.id,
        playerId: entry.player ? (seatOf.get(entry.player)?.id ?? null) : null,
        kind: entry.kind,
        messageKey: entry.textKey,
        messageParams: entry.textParams ?? undefined,
        detailKey: entry.detailKey ?? null,
        detailParams: entry.detailParams ?? undefined,
        createdAt: new Date(Date.now() - (log.length - index) * 60_000),
      },
    });
  }

  console.log(
    `✓ demo game "Saxon City demo" (join code SAXON1) with ${PLAYERS.length} players`,
  );
  console.log(
    `  sign in as ${PLAYERS.map((p) => `${p.id}@saxon.city`).join(", ")} — password: ${DEMO_PASSWORD}`,
  );
}

async function main() {
  await seedReference();
  await seedDemoGame();
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
