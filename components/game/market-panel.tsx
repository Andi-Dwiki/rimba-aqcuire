"use client";

import { Lock, ShieldQuestion } from "lucide-react";

import { CorpSwatch, Money } from "@/components/corp-chip";
import { useT } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CORPORATIONS, SAFE_SIZE, type CorpId } from "@/lib/corporations";
import { quote } from "@/lib/price-chart";
import { cn } from "@/lib/utils";

export interface MarketRow {
  id: CorpId;
  size: number;
  stocksLeft: number;
}

export function MarketPanel({
  rows,
  className,
}: {
  rows: MarketRow[];
  className?: string;
}) {
  const t = useT();
  const byId = new Map(rows.map((r) => [r.id, r]));

  return (
    <div className={cn("divide-y divide-border/70", className)}>
      {CORPORATIONS.map((c) => {
        const row = byId.get(c.id);
        const active = Boolean(row && row.size > 0);
        const q = row && active ? quote(c.tier, row.size) : null;
        const safe = (row?.size ?? 0) >= SAFE_SIZE;

        return (
          <div key={c.id} className="flex items-center gap-3 py-2.5">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
              style={
                active
                  ? {
                      backgroundColor: c.color,
                      color: c.ink,
                      boxShadow:
                        "inset 0 1px 0 rgb(255 255 255 / 0.35), 0 3px 0 rgb(0 0 0 / 0.35)",
                    }
                  : undefined
              }
            >
              {active ? (
                c.name.slice(0, 2).toUpperCase()
              ) : (
                <span className="flex size-9 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground">
                  <ShieldQuestion className="size-4" />
                </span>
              )}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold">{c.name}</p>
                {safe ? (
                  <Badge variant="secondary" className="h-5 gap-1 px-1.5 text-[10px]">
                    <Lock className="size-2.5" /> {t("common.labels.safe")}
                  </Badge>
                ) : null}
                {!active ? (
                  <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                    {t("common.labels.notFounded")}
                  </Badge>
                ) : null}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {active
                  ? t("game.market.sizeTier", { count: row?.size ?? 0, tier: c.tier })
                  : t("game.market.industryTier", {
                      industry: t(`corporations.${c.id}.industry`),
                      tier: c.tier,
                    })}
              </p>
              {active ? (
                <Progress
                  value={Math.min(100, ((row?.size ?? 0) / SAFE_SIZE) * 100)}
                  className="mt-1.5 h-1"
                />
              ) : null}
            </div>

            <div className="shrink-0 text-right">
              <p className="text-sm numeral-pop">
                {q ? <Money amount={q.price} /> : <span className="text-muted-foreground">—</span>}
              </p>
              <p className="text-xs text-muted-foreground tabular">
                {t("common.labels.stocksLeft", { count: row?.stocksLeft ?? 0 })}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TrayStrip({ rows }: { rows: MarketRow[] }) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
      {rows.map((r) => (
        <span key={r.id} className="inline-flex items-center gap-1.5">
          <CorpSwatch id={r.id} className="size-2.5" />
          <span className="tabular font-semibold">{r.stocksLeft}</span>
          <span className="text-muted-foreground">{t("game.market.inTray")}</span>
        </span>
      ))}
    </div>
  );
}
