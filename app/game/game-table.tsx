"use client";

import {
  CircleSlash,
  Coins,
  Eye,
  EyeOff,
  Flag,
  Layers,
  Merge,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  buyStocksAction,
  discardUnplayableAction,
  drawTileAction,
  foundCorporationAction,
  placeTileAction,
  skipBuyingAction,
  toggleHoldingsAction,
  type ActionResult,
} from "@/app/game/actions";
import { announceEndGameAction } from "@/app/game/merger-actions";
import { GameBoard } from "@/components/board/game-board";
import { CorpChip, Money } from "@/components/corp-chip";
import { DrawTileOverlay } from "@/components/game-fx/draw-tile-overlay";
import { burstConfetti } from "@/components/game-fx/motion";
import { useFreshTiles } from "@/components/game-fx/use-fresh-tiles";
import { ActivityLog } from "@/components/game/activity-log";
import { BuyStocksDialog } from "@/components/game/buy-stocks-dialog";
import { EndGameDialog } from "@/components/game/end-game-dialog";
import { FoundCorporationDialog } from "@/components/game/found-corporation-dialog";
import { MarketPanel } from "@/components/game/market-panel";
import { BankStrip, PlayerPanel } from "@/components/game/player-panel";
import { TileRack } from "@/components/game/tile-rack";
import { TurnTracker } from "@/components/game/turn-tracker";
import { UnplayableTilesDialog } from "@/components/game/unplayable-tiles-dialog";
import { useT } from "@/components/language-provider";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { toBoard, type PlacedTile } from "@/lib/board";
import { corp, SAFE_SIZE, type CorpId } from "@/lib/corporations";
import {
  phaseToStep,
  type GameTableState,
  type UnplayableTile,
} from "@/lib/game-types";
import { quote } from "@/lib/price-chart";
import { cn } from "@/lib/utils";

/** Refresh cadence while waiting for the other players to move. */
const POLL_MS = 5000;

export function GameTable({
  state,
  unplayable,
}: {
  state: GameTableState;
  unplayable: UnplayableTile[];
}) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const { game, me, players, corporations } = state;
  const step = phaseToStep(game.phase);

  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [foundContext, setFoundContext] = useState<{
    tile: string;
    tiles: string[];
  } | null>(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [unplayableOpen, setUnplayableOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [inspecting, setInspecting] = useState<string | null>(null);
  /** Display only: shows the bag-shake overlay while a draw is in flight. */
  const [drawFx, setDrawFx] = useState(false);

  // Clear the overlay a beat after the draw settles, so the animation always
  // gets a readable moment without ever delaying the request itself.
  useEffect(() => {
    if (!drawFx) return;
    const timer = setTimeout(() => {
      if (!pending) setDrawFx(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [drawFx, pending]);

  // Poll while it is somebody else's turn so the board stays live.
  useEffect(() => {
    if (me.isMyTurn) return;
    const timer = setInterval(() => router.refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [me.isMyTurn, router, game.phase]);

  // Display-only: which squares appeared since the last render, so they can
  // land with a bounce. Read-only diff of server state — see useFreshTiles.
  const freshTiles = useFreshTiles(state.board.map((tile) => tile.label));

  const board = useMemo(() => {
    const tiles: PlacedTile[] = state.board.map((tile) => ({
      id: tile.label,
      owner: (tile.corporationId as CorpId | null) ?? "unincorporated",
      hq: tile.isHeadquarters,
      fresh: freshTiles.has(tile.label),
    }));
    return toBoard(tiles);
  }, [state.board, freshTiles]);

  const sizes = useMemo(
    () => Object.fromEntries(corporations.map((c) => [c.id, c.size])),
    [corporations],
  );
  const largest = corporations.reduce((max, c) => Math.max(max, c.size), 0);
  const allSafe =
    corporations.length > 0 && corporations.every((c) => c.size >= SAFE_SIZE);

  /** Toast the i18n key an action failed with, or run the success callback. */
  const handle = <T,>(
    promise: Promise<ActionResult<T>>,
    onSuccess?: (data: T) => void,
  ) => {
    startTransition(async () => {
      const result = await promise;
      if (!result.ok) {
        toast.error(t(result.messageKey, result.details));
        router.refresh();
        return;
      }
      onSuccess?.(result.data);
      router.refresh();
    });
  };

  const placeTile = (label: string) => {
    setSelectedTile(null);
    handle(placeTileAction(game.id, label), (data) => {
      const outcome = (data as { outcome?: string })?.outcome;
      if (outcome === "FOUND") {
        const tiles =
          (data as { newlyIncorporated?: string[] }).newlyIncorporated ?? [label];
        setFoundContext({ tile: label, tiles });
        return;
      }
      if (outcome === "MERGE") {
        toast.warning(t("game.turn.mergerToast"), {
          description: t("game.turn.mergerToastBody"),
        });
        return;
      }
      toast.success(t("game.turn.placedToast", { tile: label }));
    });
  };

  const currentPlayer = players.find((player) => player.id === game.currentPlayerId);

  return (
    <PageShell width="wide" className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500">
      <PageHeader
        kicker={t("game.kicker", { round: game.round })}
        title={
          me.isMyTurn
            ? t("game.title", { name: me.name })
            : t("game.waitingTitle", { name: currentPlayer?.name ?? "—" })
        }
        description={t("game.description")}
        actions={
          <>
            <Badge variant="outline" className="tabular">
              {t("game.joinCode", { code: game.joinCode })}
            </Badge>
            {game.isHost ? (
              <Button
                variant="outline"
                disabled={pending}
                onClick={() =>
                  handle(toggleHoldingsAction(game.id, !game.openHoldings))
                }
              >
                {game.openHoldings ? (
                  <Eye className="size-3.5" />
                ) : (
                  <EyeOff className="size-3.5" />
                )}
                {game.openHoldings
                  ? t("game.holdings.open")
                  : t("game.holdings.secret")}
              </Button>
            ) : null}
            <Button variant="outline" nativeButton={false} render={<Link href="/games" />}>
              {t("games.switchTable")}
            </Button>
          </>
        }
      />

      {game.phase === "MERGER_PENDING" ? (
        <Card className="mb-4 border-amber-500/50 bg-amber-500/5">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-xl">{t("game.mergerBanner.title")}</p>
              <p className="text-sm text-muted-foreground">
                {t("game.mergerBanner.body")}
              </p>
            </div>
            <Button nativeButton={false} render={<Link href={`/game/merger?g=${game.id}`} />}>
              <Merge className="size-4" />
              {t("game.turn.mergerScreen")}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <Card className="arcade-panel relative overflow-hidden">
            {/* Decorative depth behind the board. Pointer-events-none so the
                clickable area is exactly what it was before. */}
            <span
              aria-hidden
              className="arcade-field pointer-events-none absolute inset-0 -z-10"
            />
            <span
              aria-hidden
              className="arcade-weave pointer-events-none absolute inset-0 -z-10 opacity-40"
            />
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle className="font-display text-xl">
                    {t("game.board.title")}
                  </CardTitle>
                  <CardDescription>
                    {t("game.board.subtitle", { count: game.tilesInBag })}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {corporations.map((c) => (
                    <CorpChip key={c.id} id={c.id} size={c.size} safe={c.safe} />
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <GameBoard
                board={board}
                playable={step === 1 && selectedTile ? [selectedTile] : []}
                selected={selectedTile}
                onSpaceClick={placeTile}
                sizes={sizes}
                chrome="arcade"
              />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] bg-zinc-500 dark:bg-zinc-400" />
                  {t("game.board.legendUnincorporated")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] border border-dashed border-border bg-muted" />
                  {t("game.board.legendEmpty")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] bg-primary/20 ring-2 ring-inset ring-white/70 dark:ring-black/40" />
                  {t("game.board.legendHq")}
                </span>
                {selectedTile ? (
                  <span className="font-semibold text-primary">
                    {t("game.board.clickHint", { tile: selectedTile })}
                  </span>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-display text-xl">
                    {t("game.turn.title", { name: me.name })}
                  </CardTitle>
                  <CardDescription>
                    {me.isMyTurn
                      ? t("game.turn.subtitle")
                      : t("game.turn.waiting", { name: currentPlayer?.name ?? "—" })}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    <Money amount={me.money} />
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => router.refresh()}
                  >
                    <RotateCcw className="size-3.5" />
                    {t("game.turn.refresh")}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <TurnTracker phase={step} stocksBought={game.stocksBought} />

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {t("game.turn.rackLabel")}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setUnplayableOpen(true)}
                  >
                    <CircleSlash className="size-3.5" />
                    {t("game.turn.checkUnplayable")}
                  </Button>
                </div>
                <TileRack
                  tiles={me.hand}
                  selected={selectedTile}
                  onSelect={(tile) =>
                    setSelectedTile(tile === selectedTile ? null : tile)
                  }
                  disabled={!me.isMyTurn || step !== 1 || pending}
                />
                {me.setAside.length ? (
                  <p className="text-xs text-muted-foreground">
                    {t("game.turn.setAsideList", {
                      tiles: me.setAside.join(", "),
                    })}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="lg"
                  className={cn(
                    "arcade-key h-11 px-5 text-sm font-bold",
                    me.isMyTurn && step === 2 && !pending && "arcade-sheen arcade-sheen-run",
                  )}
                  disabled={!me.isMyTurn || step !== 2 || pending}
                  onClick={() => setBuyOpen(true)}
                >
                  <Coins className="size-4" />
                  {t("game.turn.buy")}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="arcade-key h-11 px-5 text-sm font-bold"
                  disabled={!me.isMyTurn || step !== 2 || pending}
                  onClick={() =>
                    handle(skipBuyingAction(game.id), () =>
                      toast(t("game.turn.skipBuyToast")),
                    )
                  }
                >
                  {t("game.turn.skipBuy")}
                </Button>
                <Button
                  size="lg"
                  variant={step === 3 ? "default" : "outline"}
                  className={cn(
                    "arcade-key h-11 px-5 text-sm font-bold",
                    me.isMyTurn && step === 3 && !pending && "arcade-sheen arcade-sheen-run",
                  )}
                  disabled={!me.isMyTurn || step !== 3 || pending}
                  onClick={() => {
                    setDrawFx(true);
                    handle(drawTileAction(game.id), () =>
                      toast.success(t("game.turn.drawToastTitle"), {
                        description: t("game.turn.drawToastBody"),
                      }),
                    );
                  }}
                >
                  <Layers className="size-4" />
                  {t("game.turn.draw")}
                </Button>
                <div className="ml-auto flex gap-2">
                  <Button
                    size="lg"
                    variant="outline"
                    className="arcade-key h-11 px-5 text-sm font-bold"
                    onClick={() => setEndOpen(true)}
                  >
                    <Flag className="size-4" />
                    {t("game.turn.endGame")}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("game.players.title")}</CardTitle>
              <CardDescription>
                {game.openHoldings
                  ? t("game.players.openNote")
                  : t("game.players.secretNote")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <PlayerPanel
                players={players}
                currentPlayerId={game.currentPlayerId}
                openHoldings={game.openHoldings}
                onSelect={setInspecting}
              />
              <BankStrip
                tilesInBag={game.tilesInBag}
                hqAvailable={state.availableCorporations.length}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("game.market.title")}</CardTitle>
              <CardDescription>{t("game.market.description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <MarketPanel
                rows={(Object.keys(state.trayRemaining) as CorpId[]).map((id) => ({
                  id,
                  size: corporations.find((c) => c.id === id)?.size ?? 0,
                  stocksLeft: state.trayRemaining[id],
                }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("game.activity.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityLog entries={state.events} />
            </CardContent>
          </Card>
        </div>
      </div>

      <DrawTileOverlay active={drawFx} />

      <FoundCorporationDialog
        open={Boolean(foundContext)}
        onOpenChange={(open) => !open && setFoundContext(null)}
        available={state.availableCorporations}
        newTiles={foundContext?.tiles ?? []}
        trayRemaining={state.trayRemaining}
        pending={pending}
        onConfirm={(corporationId, hqTile) => {
          if (!foundContext) return;
          handle(
            foundCorporationAction(game.id, {
              tile: foundContext.tile,
              corporationId,
              hqTile,
            }),
            () => {
              setFoundContext(null);
              // Visual flourish only — fired after the same success path that
              // already showed this toast.
              burstConfetti({ x: 0.5, y: 0.42 }, [corp(corporationId).color, "#ffffff"]);
              toast.success(
                t("game.turn.foundedToastTitle", { corp: corp(corporationId).name }),
                { description: t("game.turn.foundedToastBody") },
              );
            },
          );
        }}
      />

      <BuyStocksDialog
        open={buyOpen}
        onOpenChange={setBuyOpen}
        corps={corporations.map((c) => ({
          id: c.id,
          size: c.size,
          stocksLeft: c.stocksLeft,
        }))}
        wallet={me.money}
        onConfirm={(cart, total) => {
          const items = Object.entries(cart)
            .filter(([, quantity]) => quantity > 0)
            .map(([corporationId, quantity]) => ({
              corporationId: corporationId as CorpId,
              quantity,
            }));
          handle(buyStocksAction(game.id, items), (data) => {
            setBuyOpen(false);
            const count = items.reduce((sum, item) => sum + item.quantity, 0);
            // Report what the bank actually charged, not the client's estimate.
            const spent = (data as { spent?: number })?.spent ?? total;
            toast.success(t("game.turn.boughtToastTitle", { count }), {
              description: t("game.turn.boughtToastBody", {
                amount: `$${spent.toLocaleString("en-US")}`,
              }),
            });
          });
        }}
      />

      <UnplayableTilesDialog
        open={unplayableOpen}
        onOpenChange={setUnplayableOpen}
        tiles={unplayable}
        onConfirm={() =>
          handle(
            discardUnplayableAction(
              game.id,
              unplayable.map((tile) => tile.label),
            ),
            () => {
              setUnplayableOpen(false);
              toast.success(t("game.turn.setAsideToastTitle"), {
                description: t("game.turn.setAsideToastBody"),
              });
            },
          )
        }
      />

      <EndGameDialog
        open={endOpen}
        onOpenChange={setEndOpen}
        allSafe={allSafe}
        largestCorp={largest}
        isMyTurn={me.isMyTurn}
        pending={pending}
        onAnnounce={() =>
          handle(announceEndGameAction(game.id), () => {
            setEndOpen(false);
            toast.success(t("game.endGame.announcedToast"));
            router.push(`/game/end?g=${game.id}`);
          })
        }
      />

      <PlayerInspector
        state={state}
        playerId={inspecting}
        onClose={() => setInspecting(null)}
      />
    </PageShell>
  );
}

function PlayerInspector({
  state,
  playerId,
  onClose,
}: {
  state: GameTableState;
  playerId: string | null;
  onClose: () => void;
}) {
  const t = useT();
  const player = state.players.find((entry) => entry.id === playerId) ?? null;
  const visible = player?.stocks !== null && player?.money !== null;

  const rows = player
    ? state.corporations
        .map((c) => {
          const held = player.stocks?.[c.id] ?? 0;
          const price = quote(corp(c.id).tier, c.size)?.price ?? 0;
          return { id: c.id, held, price, value: held * price };
        })
        .filter((row) => row.held > 0)
    : [];
  const portfolio = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <Dialog open={Boolean(player)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{player?.name}</DialogTitle>
          <DialogDescription>
            {visible
              ? t("game.inspector.openDescription")
              : t("game.inspector.secretDescription")}
          </DialogDescription>
        </DialogHeader>

        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">
            {t("game.inspector.noStock")}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"
              >
                <CorpChip id={row.id} className="border-0 bg-transparent px-0" />
                <span className="text-xs text-muted-foreground tabular">
                  {row.held} × <Money amount={row.price} />
                </span>
                <Money amount={row.value} className="font-semibold" />
              </li>
            ))}
          </ul>
        )}

        <Separator />
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              {t("game.inspector.cash")}
            </dt>
            <dd className="font-semibold">
              <Money amount={player?.money ?? 0} />
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              {t("game.inspector.stockValue")}
            </dt>
            <dd className="font-semibold">
              <Money amount={portfolio} />
            </dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
