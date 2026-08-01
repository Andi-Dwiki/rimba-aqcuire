"use client";

import {
  ArrowRight,
  BookOpen,
  Building2,
  Coins,
  Layers,
  Lightbulb,
  Merge,
  Table2,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";

import { GameBoard } from "@/components/board/game-board";
import { useT } from "@/components/language-provider";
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
import { toBoard, type PlacedTile } from "@/lib/board";
import { corp, CORPORATIONS, type CorpId } from "@/lib/corporations";
import { GAME_CONTENTS } from "@/lib/reference";
import type { ShowcaseBoard } from "@/lib/server/showcase";

const FLOW = [
  { icon: Building2, key: "place" },
  { icon: Coins, key: "buy" },
  { icon: Layers, key: "draw" },
];

const ENTRY_POINTS = [
  { href: "/setup", icon: Users, key: "setup" },
  { href: "/game", icon: Table2, key: "game" },
  { href: "/game/merger", icon: Merge, key: "merger" },
  { href: "/game/end", icon: Trophy, key: "end" },
  { href: "/rules", icon: BookOpen, key: "rules" },
  { href: "/tips", icon: Lightbulb, key: "tips" },
];

export function HomeView({ showcase }: { showcase: ShowcaseBoard | null }) {
  const t = useT();

  const board = toBoard(
    (showcase?.tiles ?? []).map(
      (tile): PlacedTile => ({
        id: tile.label,
        owner: (tile.corporationId as CorpId | null) ?? "unincorporated",
        hq: tile.isHeadquarters,
      }),
    ),
  );

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/80">
        <div className="paper-grid absolute inset-0 opacity-70" aria-hidden />
        <div className="relative mx-auto grid w-full max-w-[1400px] items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_1fr]">
          <div className="space-y-6">
            <Badge variant="secondary" className="gap-2 rounded-full px-3 py-1">
              <span className="size-1.5 rounded-full bg-primary" />
              {t("home.badge")}
            </Badge>
            <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
              {t("home.titleBefore")}{" "}
              <span className="text-primary">{t("home.titleHighlight")}</span>{" "}
              {t("home.titleAfter")}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              {t("home.lede")}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" nativeButton={false} render={<Link href="/setup" />}>
                {t("common.actions.setUpGame")}
                <ArrowRight className="size-4" />
                </Button>
              <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/game" />}>
                {t("common.actions.openTable")}
              </Button>
              <Button size="lg" variant="ghost" nativeButton={false} render={<Link href="/rules" />}>
                {t("common.actions.howToPlay")}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-muted-foreground">
              <span className="tabular">{t("home.stats.tiles")}</span>
              <Separator orientation="vertical" className="hidden h-4 sm:block" />
              <span className="tabular">{t("home.stats.corps")}</span>
              <Separator orientation="vertical" className="hidden h-4 sm:block" />
              <span className="tabular">{t("home.stats.money")}</span>
            </div>
          </div>

          <Card className="border-border/70 shadow-xl">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-display text-xl">
                    {t("home.preview.title", { round: showcase?.round ?? 0 })}
                  </CardTitle>
                  <CardDescription>
                    {showcase
                      ? t("home.preview.subtitleLive", {
                          count: showcase.corporations.length,
                        })
                      : t("home.preview.empty")}
                  </CardDescription>
                </div>
                <Badge variant="outline" className="tabular">
                  {t("home.preview.tilesLeft", { count: showcase?.tilesInBag ?? 0 })}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <GameBoard board={board} density="sm" />
              <div className="flex flex-wrap gap-1.5">
                {(showcase?.corporations ?? []).map((c) => {
                  const meta = corp(c.id);
                  return (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{ backgroundColor: meta.color, color: meta.ink }}
                    >
                      {meta.name}
                      <span className="tabular opacity-80">{c.size}</span>
                    </span>
                  );
                })}
                {showcase?.notFounded.length ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                    {t("home.preview.notFounded", {
                      corps: showcase.notFounded
                        .map((id) => corp(id as CorpId).name)
                        .join(" · "),
                    })}
                  </span>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Turn flow */}
      <section className="mx-auto w-full max-w-[1400px] px-4 py-14 sm:px-6">
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {t("home.flow.kicker")}
          </p>
          <h2 className="font-display text-3xl tracking-tight">
            {t("home.flow.heading")}
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {FLOW.map((step, i) => (
            <Card key={step.key} className="h-full">
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <step.icon className="size-5" />
                  </span>
                  <span className="font-display text-3xl text-muted-foreground/40">
                    {i + 1}
                  </span>
                </div>
                <h3 className="text-base font-semibold">
                  {t(`home.flow.${step.key}.title`)}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t(`home.flow.${step.key}.body`)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Corporations */}
      <section className="border-y border-border/80 bg-muted/30">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t("home.corps.kicker")}
              </p>
              <h2 className="font-display text-3xl tracking-tight">
                {t("home.corps.heading")}
              </h2>
            </div>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/rules/info-card" />}>
                {t("home.corps.cta")}
                <ArrowRight className="size-3.5" />
              </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CORPORATIONS.map((c) => (
              <Card key={c.id} className="overflow-hidden pt-0">
                <div className="h-1.5 w-full" style={{ backgroundColor: c.color }} />
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl">{c.name}</h3>
                    <Badge variant="secondary" className="text-[10px]">
                      {t("common.labels.tier", { tier: c.tier })}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {t(`corporations.${c.id}.industry`)}
                  </p>
                  <p className="text-sm italic leading-relaxed text-muted-foreground">
                    {t(`corporations.${c.id}.tagline`)}
                  </p>
                </CardContent>
              </Card>
            ))}
            <Card className="border-dashed">
              <CardContent className="space-y-2">
                <h3 className="font-display text-xl">{t("home.corps.boxTitle")}</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {GAME_CONTENTS.map((item) => (
                    <li key={item.key} className="flex justify-between gap-2">
                      <span>{t(`rules.contents.items.${item.key}`)}</span>
                      <span className="tabular font-semibold text-foreground">
                        {item.qty}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Entry points */}
      <section className="mx-auto w-full max-w-[1400px] px-4 py-14 sm:px-6">
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {t("home.entry.kicker")}
          </p>
          <h2 className="font-display text-3xl tracking-tight">
            {t("home.entry.heading")}
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ENTRY_POINTS.map((item) => (
            <Link key={item.href} href={item.href} className="group">
              <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-primary/50 group-hover:shadow-md">
                <CardContent className="space-y-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground">
                    <item.icon className="size-5" />
                  </span>
                  <h3 className="flex items-center gap-1.5 text-base font-semibold">
                    {t(`home.entry.${item.key}.title`)}
                    <ArrowRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {t(`home.entry.${item.key}.body`)}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
