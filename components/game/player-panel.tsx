"use client";

import { Banknote, EyeOff, Landmark, TriangleAlert } from "lucide-react";

import { CorpSwatch, Money } from "@/components/corp-chip";
import { useT } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { CORPORATIONS } from "@/lib/corporations";
import type { PlayerView } from "@/lib/game-types";
import { cn } from "@/lib/utils";

export function PlayerPanel({
  players,
  currentPlayerId,
  openHoldings,
  onSelect,
}: {
  players: PlayerView[];
  currentPlayerId: string | null;
  openHoldings: boolean;
  onSelect?: (playerId: string) => void;
}) {
  const t = useT();
  return (
    <ul className="space-y-2">
      {players.map((p) => {
        const isCurrent = p.id === currentPlayerId;
        const visible =
          (openHoldings || p.isMe) && p.money !== null && p.stocks !== null;
        const broke = p.money === 0;
        const stockTotal = Object.values(p.stocks ?? {}).reduce(
          (sum, shares) => sum + (shares ?? 0),
          0,
        );

        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect?.(p.id)}
              className={cn(
                "w-full rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/50",
                isCurrent && "border-primary/70 bg-primary/5",
              )}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: p.accent }}
                >
                  {p.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold">{p.name}</p>
                    {p.isBanker ? (
                      <Badge variant="secondary" className="h-4 gap-1 px-1 text-[9px]">
                        <Landmark className="size-2.5" /> {t("common.labels.banker")}
                      </Badge>
                    ) : null}
                    {isCurrent ? (
                      <Badge className="h-4 px-1.5 text-[9px]">
                        {t("common.labels.turn")}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {visible
                      ? t("common.labels.stockCards", { count: stockTotal })
                      : t("game.players.holdingsHidden")}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  {visible ? (
                    <p
                      className={cn(
                        "text-sm font-semibold",
                        broke && "text-destructive",
                      )}
                    >
                      <Money amount={p.money ?? 0} />
                    </p>
                  ) : (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <EyeOff className="size-3" /> {t("common.labels.hidden")}
                    </p>
                  )}
                </div>
              </div>

              {visible ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {CORPORATIONS.filter((c) => (p.stocks?.[c.id] ?? 0) > 0).map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1 rounded border border-border/70 bg-background px-1.5 py-0.5 text-[11px] font-semibold"
                    >
                      <CorpSwatch id={c.id} className="size-2" />
                      {p.stocks?.[c.id]}
                    </span>
                  ))}
                  {stockTotal === 0 ? (
                    <span className="text-[11px] text-muted-foreground">
                      {t("game.players.noStock")}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {broke && visible ? (
                <p className="mt-2 flex items-start gap-1.5 rounded-md bg-destructive/10 px-2 py-1.5 text-[11px] leading-snug text-destructive">
                  <TriangleAlert className="mt-px size-3 shrink-0" />
                  {t("game.players.broke")}
                </p>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function BankStrip({
  tilesInBag,
  hqAvailable,
}: {
  tilesInBag: number;
  hqAvailable: number;
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <Banknote className="size-3.5" />
        {t("game.bank.paysBonuses")}
      </span>
      <span className="tabular">
        {t("game.bank.tilesFacedown", { count: tilesInBag })}
      </span>
      <span className="tabular">
        {t("game.bank.hqAvailable", { count: hqAvailable })}
      </span>
    </div>
  );
}
