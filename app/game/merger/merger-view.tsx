"use client";

import {
  ArrowRight,
  Banknote,
  Building2,
  Check,
  HandCoins,
  Merge,
  Repeat2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  chooseSurvivorAction,
  disposeStockAction,
  payBonusesAction,
  type ActionResult,
} from "@/app/game/merger-actions";
import { GameBoard } from "@/components/board/game-board";
import { Money } from "@/components/corp-chip";
import { InfoCardTable } from "@/components/info-card-table";
import { useLanguage } from "@/components/language-provider";
import { PageHeader, PageShell } from "@/components/page-shell";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import { quote, rowIndexFor } from "@/lib/price-chart";
import type { MergerState } from "@/lib/server/merger-service";

interface TieExample {
  title: string;
  holdings: string;
  rule: string;
  math: string;
  outcome: string;
}

/** Poll so the other players see the merger progress without refreshing. */
const POLL_MS = 4000;

export function MergerView({
  state,
  gameId,
}: {
  state: MergerState;
  gameId: string;
}) {
  const { t, tRaw } = useLanguage();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const tieExamples = tRaw<TieExample[]>("merger.tieExamples");

  const { merger, defuncts, me, players } = state;
  const money = (amount: number) => `$${amount.toLocaleString("en-US")}`;
  const nameOf = (playerId: string) =>
    players.find((player) => player.id === playerId)?.name ?? "—";

  const active = defuncts.find((defunct) => defunct.id === state.activeDefunctId);
  const myShares =
    active?.shareholders.find((row) => row.playerId === me.playerId)?.shares ?? 0;

  const [keep, setKeep] = useState(0);
  const [sell, setSell] = useState(0);
  const [trade, setTrade] = useState(0);

  // Reset the steppers whenever it becomes this player's turn on a new corp.
  useEffect(() => {
    setKeep(myShares);
    setSell(0);
    setTrade(0);
  }, [myShares, active?.id]);

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [router]);

  const handle = <T,>(promise: Promise<ActionResult<T>>, onSuccess?: () => void) => {
    startTransition(async () => {
      const result = await promise;
      if (!result.ok) {
        toast.error(t(result.messageKey, result.details));
        router.refresh();
        return;
      }
      onSuccess?.();
      router.refresh();
    });
  };

  const board = toBoard(
    state.board.map(
      (tile): PlacedTile => ({
        id: tile.label,
        owner: (tile.corporationId as CorpId | null) ?? "unincorporated",
        hq: tile.isHeadquarters,
      }),
    ),
  );

  const survivor = merger.survivorId ? corp(merger.survivorId) : null;
  const step =
    merger.status === "AWAITING_SURVIVOR" || merger.status === "AWAITING_PAYOUT"
      ? 1
      : 2;

  const move = (to: "keep" | "sell" | "trade", delta: number) => {
    const next = { keep, sell, trade };
    next[to] += delta;
    if (to !== "keep") next.keep -= delta;
    if (next.keep < 0 || next[to] < 0) return;
    if (next.keep + next.sell + next.trade !== myShares) return;
    setKeep(next.keep);
    setSell(next.sell);
    setTrade(next.trade);
  };

  return (
    <PageShell width="wide">
      <PageHeader
        kicker={t("merger.kicker")}
        title={
          survivor && active
            ? t("merger.title", {
                defunct: corp(active.corporationId).name,
                survivor: survivor.name,
              })
            : t("merger.titleUnresolved")
        }
        description={t("merger.description", {
          name: nameOf(merger.mergemakerId),
          tile: merger.triggerTile,
        })}
        actions={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/game?g=${gameId}`} />}
          >
            {t("common.actions.backToTable")}
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            {[
              { n: 1, label: t("merger.stepOne") },
              { n: 2, label: t("merger.stepTwo") },
            ].map((s) => (
              <div
                key={s.n}
                className={
                  step === s.n
                    ? "flex-1 rounded-lg border border-primary/60 bg-primary/5 px-3 py-2.5 text-center text-sm font-semibold"
                    : "flex-1 rounded-lg border border-dashed px-3 py-2.5 text-center text-sm font-semibold text-muted-foreground"
                }
              >
                {s.label}
              </div>
            ))}
          </div>

          {/* Tie for largest — the mergemaker names the survivor. */}
          {merger.status === "AWAITING_SURVIVOR" ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-2xl">
                  {t("merger.survivor.title")}
                </CardTitle>
                <CardDescription>{t("merger.survivor.description")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {merger.isMergemaker ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {merger.survivorChoices.map((id) => (
                      <Button
                        key={id}
                        variant="outline"
                        disabled={pending}
                        onClick={() =>
                          handle(chooseSurvivorAction(gameId, id), () =>
                            toast.success(
                              t("merger.survivor.chosen", { corp: corp(id).name }),
                            ),
                          )
                        }
                      >
                        <span
                          className="mr-2 size-3 rounded-[3px]"
                          style={{ backgroundColor: corp(id).color }}
                        />
                        {corp(id).name}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                    {t("merger.survivor.waiting", {
                      name: nameOf(merger.mergemakerId),
                    })}
                  </p>
                )}
              </CardContent>
            </Card>
          ) : null}

          {/* Step 1 — bonuses */}
          {merger.status === "AWAITING_PAYOUT" && active ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-2xl">
                  {t("merger.bonus.title")}
                </CardTitle>
                <CardDescription>
                  {t("merger.bonus.description", {
                    corp: corp(active.corporationId).name,
                    tile: merger.triggerTile,
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {defuncts.map((defunct) => (
                  <div key={defunct.id} className="space-y-2">
                    {defuncts.length > 1 ? (
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        {corp(defunct.corporationId).name} ·{" "}
                        {t("common.labels.tiles", { count: defunct.size })}
                      </p>
                    ) : null}
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("merger.bonus.colPlayer")}</TableHead>
                          <TableHead className="text-center">
                            {t("merger.bonus.colStock", {
                              corp: corp(defunct.corporationId).name,
                            })}
                          </TableHead>
                          <TableHead className="text-center">
                            {t("merger.bonus.colRank")}
                          </TableHead>
                          <TableHead className="text-right">
                            {t("merger.bonus.colBonus")}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {defunct.shareholders.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={4}
                              className="text-center text-sm text-muted-foreground"
                            >
                              {t("merger.bonus.nobodyHolds", {
                                corp: corp(defunct.corporationId).name,
                              })}
                            </TableCell>
                          </TableRow>
                        ) : (
                          defunct.shareholders.map((row) => (
                            <TableRow key={row.playerId}>
                              <TableCell className="font-medium">
                                {nameOf(row.playerId)}
                                {row.playerId === merger.mergemakerId ? (
                                  <Badge
                                    variant="secondary"
                                    className="ml-2 text-[10px]"
                                  >
                                    {t("common.labels.mergemaker")}
                                  </Badge>
                                ) : null}
                              </TableCell>
                              <TableCell className="text-center font-semibold tabular">
                                {row.shares}
                              </TableCell>
                              <TableCell className="text-center">
                                {row.rank ? (
                                  <Badge variant="outline">
                                    {t(`common.ranks.${row.rank.toLowerCase()}`)}
                                  </Badge>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    —
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {row.bonus > 0 ? (
                                  <Money amount={row.bonus} />
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                ))}

                <div className="rounded-lg border bg-muted/30 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {t("merger.bonus.infoCardLabel", {
                      corp: corp(active.corporationId).name,
                      size: active.size,
                    })}
                  </p>
                  <InfoCardTable
                    compact
                    highlightRow={rowIndexFor(
                      corp(active.corporationId).tier,
                      active.size,
                    )}
                    highlightTier={corp(active.corporationId).tier}
                  />
                </div>

                {merger.isMergemaker ? (
                  <Button
                    className="w-full"
                    disabled={pending}
                    onClick={() =>
                      handle(payBonusesAction(gameId), () =>
                        toast.success(t("merger.bonus.paidToast")),
                      )
                    }
                  >
                    {t("merger.bonus.pay")}
                    <ArrowRight className="size-4" />
                  </Button>
                ) : (
                  <p className="rounded-md bg-muted px-3 py-2 text-center text-sm text-muted-foreground">
                    {t("merger.bonus.waiting", { name: nameOf(merger.mergemakerId) })}
                  </p>
                )}

                <Accordion>
                  {tieExamples.map((example) => (
                    <AccordionItem key={example.title} value={example.title}>
                      <AccordionTrigger className="text-sm">
                        {example.title}
                      </AccordionTrigger>
                      <AccordionContent className="space-y-2 text-sm text-muted-foreground">
                        <p>
                          <span className="font-semibold text-foreground">
                            {t("merger.bonus.holdingsLabel")}
                          </span>{" "}
                          {example.holdings}
                        </p>
                        <p>{example.rule}</p>
                        <p className="rounded-md bg-muted px-3 py-2 font-mono text-xs text-foreground">
                          {example.math}
                        </p>
                        <p>{example.outcome}</p>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          ) : null}

          {/* Step 2 — keep / sell / trade */}
          {merger.status === "AWAITING_DISPOSAL" && active && survivor ? (
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-2xl">
                  {t("merger.disposal.title", {
                    corp: corp(active.corporationId).name,
                  })}
                </CardTitle>
                <CardDescription>
                  {t("merger.disposal.description", {
                    price: money(active.sellPrice),
                    survivor: survivor.name,
                    defunct: corp(active.corporationId).name,
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {active.shareholders
                  .filter((row) => row.shares > 0)
                  .map((row) => {
                    const isMe = row.playerId === me.playerId;
                    const isNext = active.nextDisposerId === row.playerId;
                    return (
                      <div
                        key={row.playerId}
                        className={
                          isNext
                            ? "rounded-lg border border-primary/60 bg-primary/5 p-3"
                            : "rounded-lg border p-3"
                        }
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">
                            {nameOf(row.playerId)}
                            {row.playerId === merger.mergemakerId ? (
                              <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {t("merger.disposal.mergemakerNote")}
                              </span>
                            ) : null}
                          </p>
                          <span className="text-xs text-muted-foreground tabular">
                            {t("merger.disposal.playerLine", {
                              count: row.shares,
                              amount: money(row.bonus),
                            })}
                          </span>
                        </div>

                        {row.disposal ? (
                          <p className="text-xs text-muted-foreground">
                            {t("merger.disposal.done", {
                              keep: row.disposal.keep,
                              sell: row.disposal.sell,
                              trade: Math.floor(row.disposal.trade / 2),
                            })}
                          </p>
                        ) : isMe && isNext ? (
                          <>
                            <div className="grid gap-2 sm:grid-cols-3">
                              {(
                                [
                                  {
                                    key: "keep" as const,
                                    icon: Wallet,
                                    value: keep,
                                    label: t("merger.disposal.keepLabel"),
                                    hint: t("merger.disposal.keepHint", {
                                      corp: corp(active.corporationId).name,
                                    }),
                                  },
                                  {
                                    key: "sell" as const,
                                    icon: HandCoins,
                                    value: sell,
                                    label: t("merger.disposal.sellLabel"),
                                    hint: t("merger.disposal.sellHint", {
                                      price: money(active.sellPrice),
                                    }),
                                  },
                                  {
                                    key: "trade" as const,
                                    icon: Repeat2,
                                    value: trade,
                                    label: t("merger.disposal.tradeLabel"),
                                    hint: t("merger.disposal.tradeHint", {
                                      corp: survivor.name,
                                    }),
                                  },
                                ]
                              ).map((option) => (
                                <div
                                  key={option.key}
                                  className="rounded-lg border p-2.5"
                                >
                                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                                    <option.icon className="size-3.5" />
                                    {option.label}
                                  </div>
                                  <div className="mt-1.5 flex items-center gap-1.5">
                                    <Button
                                      variant="outline"
                                      size="icon-sm"
                                      aria-label={t("merger.disposal.lessAria", {
                                        option: option.label,
                                      })}
                                      disabled={
                                        option.key === "keep" || option.value === 0
                                      }
                                      onClick={() => move(option.key, -1)}
                                    >
                                      −
                                    </Button>
                                    <span className="w-6 text-center text-sm font-semibold tabular">
                                      {option.value}
                                    </span>
                                    <Button
                                      variant="outline"
                                      size="icon-sm"
                                      aria-label={t("merger.disposal.moreAria", {
                                        option: option.label,
                                      })}
                                      disabled={option.key === "keep" || keep === 0}
                                      onClick={() => move(option.key, 1)}
                                    >
                                      +
                                    </Button>
                                  </div>
                                  <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                                    {option.hint}
                                  </p>
                                </div>
                              ))}
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                              <span>
                                {t("merger.disposal.cashFromSale")}{" "}
                                <Money
                                  amount={sell * active.sellPrice}
                                  className="font-semibold text-foreground"
                                />
                              </span>
                              <span>
                                {t("merger.disposal.stockReceived", {
                                  corp: survivor.name,
                                })}{" "}
                                <span className="font-semibold text-foreground tabular">
                                  {Math.floor(trade / 2)}
                                </span>
                              </span>
                              {trade % 2 === 1 ? (
                                <span className="text-destructive">
                                  {t("merger.disposal.oddLeft")}
                                </span>
                              ) : null}
                            </div>

                            <Button
                              className="mt-3 w-full"
                              disabled={pending || trade % 2 !== 0}
                              onClick={() =>
                                handle(
                                  disposeStockAction(gameId, {
                                    defunctId: active.id,
                                    keep,
                                    sell,
                                    trade,
                                  }),
                                  () => toast.success(t("merger.disposal.doneToast")),
                                )
                              }
                            >
                              <Check className="size-4" />
                              {t("merger.disposal.confirm")}
                            </Button>
                          </>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {isNext
                              ? t("merger.disposal.waitingFor", {
                                  name: nameOf(row.playerId),
                                })
                              : t("merger.disposal.queued")}
                          </p>
                        )}
                      </div>
                    );
                  })}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("merger.board.title")}</CardTitle>
              <CardDescription>
                {t("merger.board.subtitle", { tile: merger.triggerTile })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GameBoard board={board} density="sm" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("merger.summary.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {survivor ? (
                <div
                  className="rounded-lg border-l-4 bg-muted/40 p-3"
                  style={{ borderLeftColor: survivor.color }}
                >
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <Building2 className="size-4" />
                    {t("merger.summary.survives", { corp: survivor.name })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("merger.summary.survivesLive", {
                      size: merger.survivorSize,
                      price: money(merger.survivorPrice),
                      left: merger.survivorStockLeft,
                    })}
                  </p>
                </div>
              ) : null}

              {defuncts.map((defunct) => (
                <div
                  key={defunct.id}
                  className="rounded-lg border-l-4 bg-muted/40 p-3"
                  style={{ borderLeftColor: corp(defunct.corporationId).color }}
                >
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <Merge className="size-4" />
                    {t("merger.summary.defunct", {
                      corp: corp(defunct.corporationId).name,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("merger.summary.defunctBody", { size: defunct.size })}{" "}
                    {defunct.resolved ? t("merger.summary.resolved") : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("merger.disposal.sellHint", {
                      price: money(
                        quote(corp(defunct.corporationId).tier, defunct.size)?.price ?? 0,
                      ),
                    })}
                  </p>
                </div>
              ))}

              <Separator />
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex gap-2">
                  <Banknote className="mt-0.5 size-3.5 shrink-0" />
                  {t("merger.summary.noteTies")}
                </li>
                <li className="flex gap-2">
                  <Building2 className="mt-0.5 size-3.5 shrink-0" />
                  {t("merger.summary.noteSafe")}
                </li>
                <li className="flex gap-2">
                  <Merge className="mt-0.5 size-3.5 shrink-0" />
                  {t("merger.summary.noteMulti")}
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
