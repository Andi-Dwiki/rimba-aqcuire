"use client";

import { ArrowLeft, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Money } from "@/components/corp-chip";
import { InfoCardTable } from "@/components/info-card-table";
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
import { Separator } from "@/components/ui/separator";
import { CORPORATIONS, corp, SAFE_SIZE, type CorpId } from "@/lib/corporations";
import { quote } from "@/lib/price-chart";
import { cn } from "@/lib/utils";

export default function InfoCardPage() {
  const { t, tRaw } = useLanguage();
  const howToRead = tRaw<string[]>("infoCard.howToRead");
  const [selected, setSelected] = useState<CorpId>("bolt");
  const [size, setSize] = useState(5);

  const meta = corp(selected);
  const q = quote(meta.tier, size);

  return (
    <PageShell width="wide">
      <PageHeader
        kicker={t("infoCard.kicker")}
        title={t("infoCard.title")}
        description={t("infoCard.description")}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/rules" />}>
            <ArrowLeft className="size-3.5" />
            {t("common.actions.allRules")}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl">
              {t("infoCard.chartTitle")}
            </CardTitle>
            <CardDescription>{t("infoCard.chartDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <InfoCardTable highlightRow={q?.row ?? null} highlightTier={meta.tier} />
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{t("infoCard.lookupTitle")}</CardTitle>
              <CardDescription>{t("infoCard.lookupDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5">
                {CORPORATIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelected(c.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs font-semibold transition-all hover:border-primary/60",
                      selected === c.id && "border-primary ring-1 ring-primary",
                    )}
                  >
                    <span
                      className="size-3 shrink-0 rounded-[3px]"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="min-w-0 truncate">{c.name}</span>
                    <span className="ml-auto text-[10px] font-normal text-muted-foreground">
                      {t("common.labels.tierShort", { tier: c.tier })}
                    </span>
                  </button>
                ))}
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t("infoCard.sizeLabel")}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={t("infoCard.smallerAria")}
                    disabled={size <= 2}
                    onClick={() => setSize((s) => Math.max(2, s - 1))}
                  >
                    <Minus className="size-3" />
                  </Button>
                  <span className="w-14 text-center font-display text-3xl tabular">
                    {size}
                  </span>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={t("infoCard.largerAria")}
                    disabled={size >= 42}
                    onClick={() => setSize((s) => Math.min(42, s + 1))}
                  >
                    <Plus className="size-3" />
                  </Button>
                  <span className="ml-1 text-xs text-muted-foreground">
                    {t("infoCard.tilesUnit")}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[2, 5, 10, 20, 38].map((s) => (
                    <Button
                      key={s}
                      variant={size === s ? "secondary" : "ghost"}
                      size="xs"
                      onClick={() => setSize(s)}
                    >
                      {s}
                    </Button>
                  ))}
                </div>
                {size >= SAFE_SIZE ? (
                  <p className="text-xs text-muted-foreground">
                    {t("infoCard.safeNote", { size: SAFE_SIZE })}
                  </p>
                ) : null}
              </div>

              <Separator />

              <div
                className="rounded-lg border-l-4 bg-muted/40 p-3"
                style={{ borderLeftColor: meta.color }}
              >
                <p className="font-display text-xl">{meta.name}</p>
                <p className="text-xs text-muted-foreground">
                  {t("infoCard.corpLine", {
                    industry: t(`corporations.${meta.id}.industry`),
                    tier: meta.tier,
                    size,
                  })}
                </p>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <Row
                    label={t("infoCard.rowPrice")}
                    value={q?.price ?? 0}
                    strong
                  />
                  <Row label={t("infoCard.rowPrimary")} value={q?.primary ?? 0} />
                  <Row
                    label={t("infoCard.rowSecondary")}
                    value={q?.secondary ?? 0}
                  />
                  <Row label={t("infoCard.rowTertiary")} value={q?.tertiary ?? 0} />
                </dl>
                <p className="mt-3 text-xs text-muted-foreground">
                  {t("infoCard.threeStocks", {
                    amount: `$${((q?.price ?? 0) * 3).toLocaleString("en-US")}`,
                  })}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                {t("infoCard.howToReadTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2.5">
                {howToRead.map((step, i) => (
                  <li key={i} className="flex gap-2.5 text-xs leading-relaxed">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold tabular">
                      {i + 1}
                    </span>
                    <span className="text-muted-foreground">{step}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("tabular", strong ? "text-base font-bold" : "font-semibold")}>
        <Money amount={value} />
      </dd>
    </div>
  );
}
