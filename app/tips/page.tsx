"use client";

import { ArrowRight, Lightbulb, Lock, TrendingUp } from "lucide-react";
import Link from "next/link";

import { Money } from "@/components/corp-chip";
import { useLanguage } from "@/components/language-provider";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CORPORATIONS, SAFE_SIZE } from "@/lib/corporations";
import { quote } from "@/lib/price-chart";

interface Tip {
  title: string;
  body: string;
}

export default function TipsPage() {
  const { t, tRaw } = useLanguage();
  const tips = tRaw<Tip[]>("tips.items");

  return (
    <PageShell>
      <PageHeader
        kicker={t("tips.kicker")}
        title={t("tips.title")}
        description={t("tips.description")}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/rules/info-card" />}>
            {t("tips.cta")}
            <ArrowRight className="size-3.5" />
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {tips.map((tip, i) => (
          <Card key={tip.title} className="h-full">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Lightbulb className="size-4" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {t("tips.tipLabel", { index: i + 1 })}
                  </p>
                  <CardTitle className="text-base">{tip.title}</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {tip.body}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-2xl">
            <TrendingUp className="size-5" />
            {t("tips.growth.title")}
          </CardTitle>
          <CardDescription>{t("tips.growth.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {CORPORATIONS.map((c) => {
              const founded = quote(c.tier, 2);
              const safe = quote(c.tier, SAFE_SIZE);
              const huge = quote(c.tier, 38);
              return (
                <div key={c.id} className="rounded-lg border p-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-[3px]"
                      style={{ backgroundColor: c.color }}
                    />
                    <p className="text-sm font-semibold">{c.name}</p>
                    <span className="ml-auto text-[10px] uppercase tracking-wide text-muted-foreground">
                      {t("common.labels.tier", { tier: c.tier })}
                    </span>
                  </div>
                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">
                        {t("tips.growth.tiles", { count: 2 })}
                      </dt>
                      <dd className="font-semibold">
                        <Money amount={founded?.price ?? 0} />
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="flex items-center gap-1 text-muted-foreground">
                        <Lock className="size-2.5" />
                        {t("tips.growth.tiles", { count: SAFE_SIZE })}
                      </dt>
                      <dd className="font-semibold">
                        <Money amount={safe?.price ?? 0} />
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">
                        {t("tips.growth.tiles", { count: 38 })}
                      </dt>
                      <dd className="font-semibold">
                        <Money amount={huge?.price ?? 0} />
                      </dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4 border-primary/40 bg-primary/5">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-xl">{t("tips.ctaCard.title")}</p>
            <p className="text-sm text-muted-foreground">
              {t("tips.ctaCard.body")}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href="/game" />}>
              {t("common.actions.gameTable")}
            </Button>
            <Button nativeButton={false} render={<Link href="/setup" />}>
              {t("common.actions.newGame")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}
