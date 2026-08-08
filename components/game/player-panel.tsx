"use client";

import {
  Banknote,
  Building2,
  EyeOff,
  Landmark,
  Layers,
  TriangleAlert,
} from "lucide-react";

import { CorpSwatch, Money } from "@/components/corp-chip";
import {
  SPRING,
  STAGGER,
  STAGGER_ITEM,
  motion,
  useReducedMotion,
} from "@/components/game-fx/motion";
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
  const reduced = useReducedMotion();
  return (
    <motion.ul
      className="space-y-2"
      variants={STAGGER}
      initial="hidden"
      animate="visible"
    >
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
          <motion.li
            key={p.id}
            variants={STAGGER_ITEM}
            whileHover={reduced ? undefined : { scale: 1.015 }}
            whileTap={reduced ? undefined : { scale: 0.99 }}
            transition={SPRING}
          >
            <button
              type="button"
              onClick={() => onSelect?.(p.id)}
              className={cn(
                "relative w-full overflow-hidden rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/50",
                "shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_2px_0_rgb(0_0_0/0.22)]",
                isCurrent &&
                  "border-primary/70 bg-primary/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_3px_0_color-mix(in_oklab,var(--primary)_45%,black),0_8px_20px_-8px_color-mix(in_oklab,var(--primary)_60%,transparent)]",
              )}
            >
              {/* Sheen sweeping across whoever is on turn. */}
              {isCurrent && !reduced ? (
                <span
                  aria-hidden
                  className="arcade-sheen arcade-sheen-run pointer-events-none absolute inset-0 rounded-xl"
                />
              ) : null}
              <div className="flex items-center gap-2.5">
                <motion.span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ring-2 ring-white/25"
                  style={{
                    backgroundColor: p.accent,
                    boxShadow: "0 3px 0 rgb(0 0 0 / 0.35), inset 0 1px 0 rgb(255 255 255 / 0.4)",
                  }}
                  animate={
                    isCurrent && !reduced ? { scale: [1, 1.08, 1] } : undefined
                  }
                  transition={
                    isCurrent && !reduced
                      ? { duration: 2, repeat: Infinity, ease: "easeInOut" }
                      : undefined
                  }
                >
                  {p.initials}
                </motion.span>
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
                        "text-base numeral-pop",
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
                      className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background px-2 py-0.5 text-[11px] font-semibold shadow-[0_1px_0_rgb(0_0_0/0.25)]"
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
          </motion.li>
        );
      })}
    </motion.ul>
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
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/60 px-2.5 py-1 text-muted-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_1px_0_rgb(0_0_0/0.25)]">
        <Banknote className="size-3.5" />
        {t("game.bank.paysBonuses")}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/60 px-2.5 py-1 tabular text-muted-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_1px_0_rgb(0_0_0/0.25)]">
        <Layers className="size-3.5" />
        {t("game.bank.tilesFacedown", { count: tilesInBag })}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/60 px-2.5 py-1 tabular text-muted-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_1px_0_rgb(0_0_0/0.25)]">
        <Building2 className="size-3.5" />
        {t("game.bank.hqAvailable", { count: hqAvailable })}
      </span>
    </div>
  );
}
