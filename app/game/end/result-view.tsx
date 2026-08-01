"use client";

import { Banknote, Crown, Flag, Medal, RefreshCw, Trophy, XCircle } from "lucide-react";
import Link from "next/link";

import { GameBoard } from "@/components/board/game-board";
import { CorpSwatch, Money } from "@/components/corp-chip";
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
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toBoard, type PlacedTile } from "@/lib/board";
import { corp, type CorpId } from "@/lib/corporations";
import type { GameResultView } from "@/lib/server/endgame-service";
import { cn } from "@/lib/utils";

export function ResultView({ result }: { result: GameResultView }) {
  const t = useT();
  const money = (amount: number) => `$${amount.toLocaleString("en-US")}`;
  const nameOf = (playerId: string) =>
    result.players.find((player) => player.id === playerId)?.name ?? "—";
  const playerOf = (playerId: string) =>
    result.players.find((player) => player.id === playerId);

  const winner = result.scores[0];
  const board = toBoard(
    result.board.map(
      (tile): PlacedTile => ({
        id: tile.label,
        owner: (tile.corporationId as CorpId | null) ?? "unincorporated",
        hq: tile.isHeadquarters,
      }),
    ),
  );

  const sharesOf = (playerId: string, corporationId: CorpId) =>
    result.holdings.find(
      (holding) =>
        holding.playerId === playerId && holding.corporationId === corporationId,
    )?.shares ?? 0;

  return (
    <PageShell width="wide">
      <PageHeader
        kicker={t("end.kicker", {
          round: result.game.round,
          name: result.result.announcedBy ?? "—",
        })}
        title={t("end.title")}
        description={
          result.result.reason === "ALL_SAFE"
            ? t("end.triggerAllSafe")
            : t("end.trigger", { size: result.result.largestCorporationSize })
        }
        actions={
          <>
            <Button variant="outline" nativeButton={false} render={<Link href="/games" />}>
              {t("games.title")}
            </Button>
            <Button nativeButton={false} render={<Link href="/setup" />}>
              <RefreshCw className="size-3.5" />
              {t("common.actions.newGame")}
            </Button>
          </>
        }
      />

      {winner ? (
        <Card className="mb-4 overflow-hidden pt-0">
          <div className="h-1.5 w-full bg-primary" />
          <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span
                className="flex size-14 items-center justify-center rounded-2xl text-lg font-bold text-white"
                style={{ backgroundColor: playerOf(winner.playerId)?.accent }}
              >
                {playerOf(winner.playerId)?.initials}
              </span>
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  <Crown className="size-3.5 text-primary" />
                  {t("end.winnerLabel")}
                </p>
                <h2 className="font-display text-3xl leading-tight">
                  {nameOf(winner.playerId)}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t("end.winnerBreakdown", {
                    cash: money(winner.cash),
                    bonus: money(winner.bonusTotal),
                    sales: money(winner.salesTotal),
                  })}
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {t("end.finalTotal")}
              </p>
              <p className="font-display text-4xl">
                <Money amount={winner.total} />
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl">
                <Banknote className="size-5" />
                {t("end.step1.title")}
              </CardTitle>
              <CardDescription>{t("end.step1.description")}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {result.corporations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("end.step1.noneActive")}
                </p>
              ) : (
                result.corporations.map((corporation) => {
                  const meta = corp(corporation.id);
                  return (
                    <div
                      key={corporation.id}
                      className="overflow-hidden rounded-lg border"
                    >
                      <div
                        className="flex items-center justify-between gap-2 px-3 py-2"
                        style={{ backgroundColor: meta.color, color: meta.ink }}
                      >
                        <span className="font-display text-lg">{meta.name}</span>
                        <span className="text-xs font-semibold tabular">
                          {t("end.step1.corpLine", {
                            size: corporation.size,
                            price: money(corporation.price),
                          })}
                        </span>
                      </div>
                      <ul className="divide-y">
                        {corporation.payouts.map((payout) => (
                          <li
                            key={`${corporation.id}-${payout.playerId}-${payout.rank}`}
                            className="flex items-center gap-2 px-3 py-2 text-sm"
                          >
                            <span className="w-20 shrink-0 text-xs text-muted-foreground">
                              {t(`common.ranks.${payout.rank.toLowerCase()}`)}
                            </span>
                            <span className="min-w-0 flex-1 truncate font-medium">
                              {nameOf(payout.playerId)}
                              <span className="ml-1.5 text-xs text-muted-foreground tabular">
                                {t("common.labels.stockCount", {
                                  count: payout.shares,
                                })}
                              </span>
                            </span>
                            {payout.tied ? (
                              <Badge variant="secondary" className="text-[10px]">
                                {t("common.labels.tied")}
                              </Badge>
                            ) : null}
                            <Money amount={payout.amount} className="font-semibold" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl">
                <Medal className="size-5" />
                {t("end.step2.title")}
              </CardTitle>
              <CardDescription>{t("end.step2.description")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto">
                <Table className="min-w-[34rem]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("end.step2.colPlayer")}</TableHead>
                      {result.corporations.map((corporation) => (
                        <TableHead key={corporation.id} className="text-center">
                          <span className="inline-flex items-center gap-1.5">
                            <CorpSwatch id={corporation.id} className="size-2.5" />
                            {corp(corporation.id).name}
                          </span>
                        </TableHead>
                      ))}
                      <TableHead className="text-right">
                        {t("end.step2.colSaleValue")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.scores.map((score) => (
                      <TableRow key={score.playerId}>
                        <TableCell className="font-medium">
                          {nameOf(score.playerId)}
                        </TableCell>
                        {result.corporations.map((corporation) => {
                          const held = sharesOf(score.playerId, corporation.id);
                          return (
                            <TableCell
                              key={corporation.id}
                              className={cn(
                                "text-center tabular",
                                held === 0 && "text-muted-foreground/50",
                              )}
                            >
                              {held}
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-right font-semibold">
                          <Money amount={score.salesTotal} />
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-muted/50">
                      <TableCell className="text-xs text-muted-foreground">
                        {t("end.step2.pricePerStock")}
                      </TableCell>
                      {result.corporations.map((corporation) => (
                        <TableCell
                          key={corporation.id}
                          className="text-center text-xs tabular"
                        >
                          {money(corporation.price)}
                        </TableCell>
                      ))}
                      <TableCell />
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              {result.worthless.length ? (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-3">
                  <XCircle className="size-4 shrink-0 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {t("end.step2.worthless")}
                  </span>
                  {result.worthless.map((id) => (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold text-muted-foreground line-through"
                    >
                      <CorpSwatch id={id} className="size-2" />
                      {corp(id).name}
                    </span>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl">
                <Trophy className="size-5" />
                {t("end.step3.title")}
              </CardTitle>
              <CardDescription>{t("end.step3.description")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {result.scores.map((score) => (
                <div
                  key={score.playerId}
                  className={cn(
                    "flex flex-wrap items-center gap-3 rounded-lg border p-3",
                    score.rank === 1 && "border-primary/60 bg-primary/5",
                  )}
                >
                  <span className="font-display text-2xl text-muted-foreground/60 tabular">
                    {score.rank}
                  </span>
                  <span
                    className="flex size-9 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: playerOf(score.playerId)?.accent }}
                  >
                    {playerOf(score.playerId)?.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      {nameOf(score.playerId)}
                      {score.rank === 1 ? (
                        <Crown className="size-3.5 text-primary" />
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("end.step3.breakdown", {
                        cash: money(score.cash),
                        bonus: money(score.bonusTotal),
                        sales: money(score.salesTotal),
                      })}
                    </p>
                  </div>
                  <p className="text-lg font-semibold">
                    <Money amount={score.total} />
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("end.board.title")}</CardTitle>
              <CardDescription>
                {t("end.board.subtitleLive", {
                  count: result.corporations.length,
                  played: result.board.length,
                })}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <GameBoard board={board} density="sm" />
              <div className="flex flex-wrap gap-1.5">
                {result.corporations.map((corporation) => {
                  const meta = corp(corporation.id);
                  return (
                    <span
                      key={corporation.id}
                      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{ backgroundColor: meta.color, color: meta.ink }}
                    >
                      {meta.name}
                      <span className="tabular opacity-80">{corporation.size}</span>
                    </span>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Flag className="size-4" />
                {t("end.how.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted-foreground">
              <p>{t("end.how.body1", { name: result.result.announcedBy ?? "—" })}</p>
              <Separator />
              <p>{t("end.how.body2")}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
