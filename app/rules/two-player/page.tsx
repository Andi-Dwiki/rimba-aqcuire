"use client";

import { ArrowLeft, Landmark, Shuffle, Users } from "lucide-react";
import Link from "next/link";

import { Money } from "@/components/corp-chip";
import { InfoCardTable } from "@/components/info-card-table";
import { useLanguage } from "@/components/language-provider";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { corp } from "@/lib/corporations";
import { quote } from "@/lib/price-chart";
import { TWO_PLAYER_EXAMPLE } from "@/lib/reference";
import { cn } from "@/lib/utils";

interface VariantRule {
  title: string;
  body: string;
}

export default function TwoPlayerPage() {
  const { t, tRaw } = useLanguage();
  const rules = tRaw<VariantRule[]>("twoPlayer.rules");
  const money = (amount: number) => `$${amount.toLocaleString("en-US")}`;
  const defunct = corp(TWO_PLAYER_EXAMPLE.defunct);
  const q = quote(defunct.tier, TWO_PLAYER_EXAMPLE.size);

  return (
    <PageShell>
      <PageHeader
        kicker={t("twoPlayer.kicker")}
        title={t("twoPlayer.title")}
        description={t("twoPlayer.description")}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/rules" />}>
            <ArrowLeft className="size-3.5" />
            {t("common.actions.allRules")}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {rules.map((rule, i) => (
          <Card key={rule.title}>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary tabular">
                  {i + 1}
                </span>
                <CardTitle className="text-base">{rule.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {rule.body}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="font-display text-2xl">
            {t("twoPlayer.example.title", {
              corp: defunct.name,
              size: TWO_PLAYER_EXAMPLE.size,
            })}
          </CardTitle>
          <CardDescription>
            {t("twoPlayer.example.description", {
              tile: TWO_PLAYER_EXAMPLE.drawnTile,
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-lg bg-zinc-500 font-display text-xl text-white dark:bg-zinc-400 dark:text-zinc-900">
              {TWO_PLAYER_EXAMPLE.drawnTile}
            </span>
            <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <Shuffle className="size-4" />
              {t("twoPlayer.example.drawn")}{" "}
              <span className="font-semibold text-foreground">
                {t("twoPlayer.example.trayStocks")}
              </span>
            </span>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("twoPlayer.example.colShareholder")}</TableHead>
                <TableHead className="text-center">
                  {t("twoPlayer.example.colStock", { corp: defunct.name })}
                </TableHead>
                <TableHead className="text-center">
                  {t("twoPlayer.example.colRank")}
                </TableHead>
                <TableHead className="text-right">
                  {t("twoPlayer.example.colBonus")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TWO_PLAYER_EXAMPLE.shareholders.map((s) => (
                <TableRow key={s.name} className={cn(s.isTray && "bg-muted/50")}>
                  <TableCell>
                    <span className="flex items-center gap-2 font-medium">
                      {s.isTray ? (
                        <Landmark className="size-4 text-muted-foreground" />
                      ) : (
                        <Users className="size-4 text-muted-foreground" />
                      )}
                      {s.isTray ? t("twoPlayer.example.tray") : s.name}
                    </span>
                  </TableCell>
                  <TableCell className="text-center font-semibold tabular">
                    {s.stocks}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline">
                      {t(`common.ranks.${s.rank}`)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {s.isTray ? (
                      <span className="text-muted-foreground line-through">
                        <Money amount={s.bonus} />
                      </span>
                    ) : (
                      <Money amount={s.bonus} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <p className="rounded-lg border border-primary/40 bg-primary/5 p-3 text-xs leading-relaxed">
            {t("twoPlayer.example.note", {
              trayBonus: money(7000),
              secondary: money(5000),
              tertiary: money(3500),
              corp: defunct.name,
              price: money(q?.price ?? 0),
            })}
          </p>

          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("twoPlayer.example.rowLabel")}
            </p>
            <InfoCardTable compact highlightRow={q?.row ?? null} highlightTier={defunct.tier} />
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4 border-dashed">
        <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {t("twoPlayer.footerNote")}
          </p>
          <Button variant="outline" nativeButton={false} render={<Link href="/game/end" />}>
            {t("twoPlayer.footerCta")}
          </Button>
        </CardContent>
      </Card>
    </PageShell>
  );
}
