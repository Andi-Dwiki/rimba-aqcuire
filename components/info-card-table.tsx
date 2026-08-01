"use client";

import { useT } from "@/components/language-provider";
import { CORPORATIONS, type Tier } from "@/lib/corporations";
import { formatBand, INFO_CARD, money } from "@/lib/price-chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const TIERS: Tier[] = [1, 2, 3];

export function InfoCardTable({
  highlightRow,
  highlightTier,
  compact,
}: {
  highlightRow?: number | null;
  highlightTier?: Tier | null;
  compact?: boolean;
}) {
  const t = useT();
  return (
    <div className="overflow-x-auto">
      <Table className={cn("min-w-[46rem]", compact && "min-w-[38rem] text-xs")}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead colSpan={3} className="text-center text-xs uppercase tracking-[0.14em]">
              {t("infoCard.table.corporationSize")}
            </TableHead>
            <TableHead className="text-center text-xs uppercase tracking-[0.14em]">
              {t("infoCard.table.buySell")}
            </TableHead>
            <TableHead className="text-center text-xs uppercase tracking-[0.14em]">
              {t("common.ranks.primary")}
            </TableHead>
            <TableHead className="text-center text-xs uppercase tracking-[0.14em]">
              {t("common.ranks.secondary")}
            </TableHead>
            <TableHead className="text-center text-xs uppercase tracking-[0.14em]">
              {t("common.ranks.tertiary")}
            </TableHead>
          </TableRow>
          <TableRow className="hover:bg-transparent">
            {TIERS.map((tier) => (
              <TableHead
                key={tier}
                className={cn(
                  "align-top text-center",
                  highlightTier === tier && "bg-primary/10",
                )}
              >
                <span className="flex flex-col items-center gap-1 py-1">
                  <span className="flex gap-1">
                    {CORPORATIONS.filter((c) => c.tier === tier).map((c) => (
                      <span
                        key={c.id}
                        title={c.name}
                        className="size-2.5 rounded-[2px]"
                        style={{ backgroundColor: c.color }}
                      />
                    ))}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {CORPORATIONS.filter((c) => c.tier === tier)
                      .map((c) => c.name)
                      .join(" · ")}
                  </span>
                </span>
              </TableHead>
            ))}
            <TableHead className="text-center text-[10px] uppercase tracking-wide text-muted-foreground">
              {t("infoCard.table.perStock")}
            </TableHead>
            <TableHead colSpan={3} className="text-center text-[10px] uppercase tracking-wide text-muted-foreground">
              {t("infoCard.table.stockholderBonus")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {INFO_CARD.map((row, i) => {
            const active = highlightRow === i;
            return (
              <TableRow
                key={i}
                className={cn(
                  "tabular",
                  active && "bg-primary/10 hover:bg-primary/10",
                )}
              >
                {TIERS.map((tier) => (
                  <TableCell
                    key={tier}
                    className={cn(
                      "text-center font-semibold",
                      highlightTier === tier && !active && "bg-primary/5",
                      highlightTier === tier && active && "font-bold",
                      !row.sizes[tier] && "text-muted-foreground/50",
                    )}
                  >
                    {formatBand(row.sizes[tier], t("infoCard.table.andOver"))}
                  </TableCell>
                ))}
                <TableCell className="text-center font-semibold">
                  {money(row.price)}
                </TableCell>
                <TableCell className="text-center">{money(row.primary)}</TableCell>
                <TableCell className="text-center">{money(row.secondary)}</TableCell>
                <TableCell className="text-center">{money(row.tertiary)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
