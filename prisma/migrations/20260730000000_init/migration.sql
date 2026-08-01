-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "GameStatus" AS ENUM ('LOBBY', 'IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "TurnPhase" AS ENUM ('PLACE_TILE', 'MERGER_PENDING', 'BUY_STOCKS', 'DRAW_TILE');

-- CreateEnum
CREATE TYPE "TileLocation" AS ENUM ('BAG', 'HAND', 'BOARD', 'SET_ASIDE');

-- CreateEnum
CREATE TYPE "GameEventKind" AS ENUM ('place', 'found', 'buy', 'merge', 'bonus', 'draw', 'note');

-- CreateEnum
CREATE TYPE "MergerStatus" AS ENUM ('AWAITING_SURVIVOR', 'AWAITING_PAYOUT', 'AWAITING_DISPOSAL', 'RESOLVED');

-- CreateEnum
CREATE TYPE "PayoutRank" AS ENUM ('PRIMARY', 'SECONDARY', 'TERTIARY');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_tokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "corporations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tier" INTEGER NOT NULL,
    "color" TEXT NOT NULL,
    "ink" TEXT NOT NULL,
    "stockSupply" INTEGER NOT NULL DEFAULT 25,
    "isSpare" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "corporations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_chart_rows" (
    "id" INTEGER NOT NULL,
    "pricePerStock" INTEGER NOT NULL,
    "primaryBonus" INTEGER NOT NULL,
    "secondaryBonus" INTEGER NOT NULL,
    "tertiaryBonus" INTEGER NOT NULL,
    "tier1Min" INTEGER,
    "tier1Max" INTEGER,
    "tier2Min" INTEGER,
    "tier2Max" INTEGER,
    "tier3Min" INTEGER,
    "tier3Max" INTEGER,

    CONSTRAINT "price_chart_rows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "games" (
    "id" TEXT NOT NULL,
    "joinCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "GameStatus" NOT NULL DEFAULT 'LOBBY',
    "hostId" TEXT NOT NULL,
    "openHoldings" BOOLEAN NOT NULL DEFAULT true,
    "maxPlayers" INTEGER NOT NULL DEFAULT 4,
    "round" INTEGER NOT NULL DEFAULT 0,
    "phase" "TurnPhase" NOT NULL DEFAULT 'PLACE_TILE',
    "currentPlayerId" TEXT,
    "shuffleSeed" TEXT NOT NULL,
    "endAnnouncedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "players" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "accent" TEXT NOT NULL,
    "seat" INTEGER NOT NULL,
    "isBanker" BOOLEAN NOT NULL DEFAULT false,
    "money" INTEGER NOT NULL DEFAULT 6000,
    "drawTile" TEXT,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tiles" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "col" INTEGER NOT NULL,
    "row" TEXT NOT NULL,
    "location" "TileLocation" NOT NULL DEFAULT 'BAG',
    "bagOrder" INTEGER NOT NULL,
    "holderId" TEXT,
    "corporationId" TEXT,
    "isHeadquarters" BOOLEAN NOT NULL DEFAULT false,
    "placedOnTurn" INTEGER,

    CONSTRAINT "tiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_corporations" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "corporationId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "hqTileId" TEXT,
    "founderId" TEXT,
    "foundedOnTurn" INTEGER,
    "defunctOnTurn" INTEGER,

    CONSTRAINT "game_corporations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_holdings" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "corporationId" TEXT NOT NULL,
    "shares" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "stock_holdings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "turns" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "phase" "TurnPhase" NOT NULL DEFAULT 'PLACE_TILE',
    "placedTileLabel" TEXT,
    "stocksBought" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "turns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_events" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "turnId" TEXT,
    "playerId" TEXT,
    "kind" "GameEventKind" NOT NULL,
    "messageKey" TEXT NOT NULL,
    "messageParams" JSONB,
    "detailKey" TEXT,
    "detailParams" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mergers" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "turnNumber" INTEGER NOT NULL,
    "mergemakerId" TEXT NOT NULL,
    "triggerTileId" TEXT NOT NULL,
    "survivorId" TEXT,
    "status" "MergerStatus" NOT NULL DEFAULT 'AWAITING_PAYOUT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "mergers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "merger_defuncts" (
    "id" TEXT NOT NULL,
    "mergerId" TEXT NOT NULL,
    "corporationId" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "merger_defuncts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "merger_payouts" (
    "id" TEXT NOT NULL,
    "defunctId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "rank" "PayoutRank" NOT NULL,
    "shares" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "tied" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "merger_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_disposals" (
    "id" TEXT NOT NULL,
    "defunctId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "keep" INTEGER NOT NULL DEFAULT 0,
    "sell" INTEGER NOT NULL DEFAULT 0,
    "trade" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_disposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_results" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "largestCorporationSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_scores" (
    "id" TEXT NOT NULL,
    "resultId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "cash" INTEGER NOT NULL,
    "bonusTotal" INTEGER NOT NULL,
    "salesTotal" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "rank" INTEGER NOT NULL,

    CONSTRAINT "player_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "endgame_payouts" (
    "id" TEXT NOT NULL,
    "resultId" TEXT NOT NULL,
    "corporationId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "rank" "PayoutRank" NOT NULL,
    "shares" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "tied" BOOLEAN NOT NULL DEFAULT false,
    "corporationSize" INTEGER NOT NULL,

    CONSTRAINT "endgame_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_providerAccountId_key" ON "accounts"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_sessionToken_key" ON "sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_token_key" ON "verification_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "corporations_name_key" ON "corporations"("name");

-- CreateIndex
CREATE UNIQUE INDEX "games_joinCode_key" ON "games"("joinCode");

-- CreateIndex
CREATE UNIQUE INDEX "games_currentPlayerId_key" ON "games"("currentPlayerId");

-- CreateIndex
CREATE INDEX "games_status_idx" ON "games"("status");

-- CreateIndex
CREATE INDEX "games_hostId_idx" ON "games"("hostId");

-- CreateIndex
CREATE INDEX "players_gameId_idx" ON "players"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "players_gameId_seat_key" ON "players"("gameId", "seat");

-- CreateIndex
CREATE UNIQUE INDEX "players_gameId_userId_key" ON "players"("gameId", "userId");

-- CreateIndex
CREATE INDEX "tiles_gameId_location_idx" ON "tiles"("gameId", "location");

-- CreateIndex
CREATE INDEX "tiles_holderId_idx" ON "tiles"("holderId");

-- CreateIndex
CREATE UNIQUE INDEX "tiles_gameId_label_key" ON "tiles"("gameId", "label");

-- CreateIndex
CREATE UNIQUE INDEX "game_corporations_hqTileId_key" ON "game_corporations"("hqTileId");

-- CreateIndex
CREATE INDEX "game_corporations_gameId_idx" ON "game_corporations"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "game_corporations_gameId_corporationId_key" ON "game_corporations"("gameId", "corporationId");

-- CreateIndex
CREATE INDEX "stock_holdings_gameId_idx" ON "stock_holdings"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "stock_holdings_playerId_corporationId_key" ON "stock_holdings"("playerId", "corporationId");

-- CreateIndex
CREATE INDEX "turns_gameId_idx" ON "turns"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "turns_gameId_number_key" ON "turns"("gameId", "number");

-- CreateIndex
CREATE INDEX "game_events_gameId_createdAt_idx" ON "game_events"("gameId", "createdAt");

-- CreateIndex
CREATE INDEX "mergers_gameId_status_idx" ON "mergers"("gameId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "merger_defuncts_mergerId_corporationId_key" ON "merger_defuncts"("mergerId", "corporationId");

-- CreateIndex
CREATE INDEX "merger_payouts_defunctId_idx" ON "merger_payouts"("defunctId");

-- CreateIndex
CREATE UNIQUE INDEX "stock_disposals_defunctId_playerId_key" ON "stock_disposals"("defunctId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "game_results_gameId_key" ON "game_results"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "player_scores_playerId_key" ON "player_scores"("playerId");

-- CreateIndex
CREATE INDEX "player_scores_resultId_idx" ON "player_scores"("resultId");

-- CreateIndex
CREATE INDEX "endgame_payouts_resultId_idx" ON "endgame_payouts"("resultId");

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_currentPlayerId_fkey" FOREIGN KEY ("currentPlayerId") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "players" ADD CONSTRAINT "players_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "players" ADD CONSTRAINT "players_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiles" ADD CONSTRAINT "tiles_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiles" ADD CONSTRAINT "tiles_holderId_fkey" FOREIGN KEY ("holderId") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiles" ADD CONSTRAINT "tiles_corporationId_fkey" FOREIGN KEY ("corporationId") REFERENCES "corporations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_corporations" ADD CONSTRAINT "game_corporations_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_corporations" ADD CONSTRAINT "game_corporations_corporationId_fkey" FOREIGN KEY ("corporationId") REFERENCES "corporations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_corporations" ADD CONSTRAINT "game_corporations_hqTileId_fkey" FOREIGN KEY ("hqTileId") REFERENCES "tiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_corporations" ADD CONSTRAINT "game_corporations_founderId_fkey" FOREIGN KEY ("founderId") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_holdings" ADD CONSTRAINT "stock_holdings_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_holdings" ADD CONSTRAINT "stock_holdings_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_holdings" ADD CONSTRAINT "stock_holdings_corporationId_fkey" FOREIGN KEY ("corporationId") REFERENCES "corporations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turns" ADD CONSTRAINT "turns_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turns" ADD CONSTRAINT "turns_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_turnId_fkey" FOREIGN KEY ("turnId") REFERENCES "turns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_events" ADD CONSTRAINT "game_events_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mergers" ADD CONSTRAINT "mergers_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mergers" ADD CONSTRAINT "mergers_mergemakerId_fkey" FOREIGN KEY ("mergemakerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mergers" ADD CONSTRAINT "mergers_triggerTileId_fkey" FOREIGN KEY ("triggerTileId") REFERENCES "tiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mergers" ADD CONSTRAINT "mergers_survivorId_fkey" FOREIGN KEY ("survivorId") REFERENCES "corporations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merger_defuncts" ADD CONSTRAINT "merger_defuncts_mergerId_fkey" FOREIGN KEY ("mergerId") REFERENCES "mergers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merger_defuncts" ADD CONSTRAINT "merger_defuncts_corporationId_fkey" FOREIGN KEY ("corporationId") REFERENCES "corporations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merger_payouts" ADD CONSTRAINT "merger_payouts_defunctId_fkey" FOREIGN KEY ("defunctId") REFERENCES "merger_defuncts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merger_payouts" ADD CONSTRAINT "merger_payouts_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_disposals" ADD CONSTRAINT "stock_disposals_defunctId_fkey" FOREIGN KEY ("defunctId") REFERENCES "merger_defuncts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_disposals" ADD CONSTRAINT "stock_disposals_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_scores" ADD CONSTRAINT "player_scores_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "game_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_scores" ADD CONSTRAINT "player_scores_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "endgame_payouts" ADD CONSTRAINT "endgame_payouts_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "game_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "endgame_payouts" ADD CONSTRAINT "endgame_payouts_corporationId_fkey" FOREIGN KEY ("corporationId") REFERENCES "corporations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "endgame_payouts" ADD CONSTRAINT "endgame_payouts_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

