"use client";

import { Building2, CircleSlash, Merge, MoveRight, Sparkles } from "lucide-react";

import { SPRING, motion, useReducedMotion } from "@/components/game-fx/motion";
import { useFreshTiles } from "@/components/game-fx/use-fresh-tiles";
import { useT } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { corp } from "@/lib/corporations";
import { EFFECT_KEY, type HandTile, type TileEffect } from "@/lib/game-types";
import { cn } from "@/lib/utils";

const EFFECT_META: Record<
  TileEffect,
  { icon: typeof Building2; tone: string }
> = {
  FOUND: { icon: Sparkles, tone: "text-primary" },
  GROW: { icon: MoveRight, tone: "text-emerald-600 dark:text-emerald-400" },
  MERGE: { icon: Merge, tone: "text-amber-600 dark:text-amber-400" },
  NOTHING: { icon: Building2, tone: "text-muted-foreground" },
  ILLEGAL: { icon: CircleSlash, tone: "text-destructive" },
};

/** The tooltip sentence for a rack tile, built from the engine's verdict. */
function hintFor(tile: HandTile): {
  key: string;
  params: Record<string, string | number>;
} {
  switch (tile.effect) {
    case "GROW":
      return {
        key: "game.hints.grow",
        params: { corp: tile.corporationId ? corp(tile.corporationId).name : "", size: tile.newSize ?? 0 },
      };
    case "FOUND":
      return {
        key: "game.hints.found",
        params: { tile: (tile.foundsWith ?? []).filter((l) => l !== tile.label).join(", ") },
      };
    case "MERGE":
      return { key: "game.hints.merge", params: {} };
    case "ILLEGAL":
      return { key: "game.hints.illegal", params: {} };
    default:
      return { key: "game.hints.nothing", params: {} };
  }
}

export function TileRack({
  tiles,
  selected,
  onSelect,
  placedTile,
  disabled,
}: {
  tiles: HandTile[];
  selected: string | null;
  onSelect: (tile: string) => void;
  placedTile?: string | null;
  disabled?: boolean;
}) {
  const t = useT();
  const reduced = useReducedMotion();

  // A tile that just arrived in the rack flips in — this is the reveal half of
  // the draw animation. Display only; the hand itself comes from the server.
  const arrived = useFreshTiles(tiles.map((tile) => tile.label));

  return (
    <div className="flex flex-wrap gap-2" style={{ perspective: "900px" }}>
      {tiles.map((tile) => {
        const hint = hintFor(tile);
        const meta = EFFECT_META[tile.effect];
        const Icon = meta.icon;
        const isPlaced = placedTile === tile.label;
        const isSelected = selected === tile.label;
        const isNew = arrived.has(tile.label) && !reduced;
        const inert = disabled || isPlaced || tile.effect === "ILLEGAL";

        return (
          <motion.div
            key={tile.label}
            className="flex min-w-[5.25rem] flex-1 sm:flex-none"
            initial={isNew ? { rotateY: -110, scale: 0.7, opacity: 0 } : false}
            animate={isNew ? { rotateY: 0, scale: 1, opacity: 1 } : undefined}
            transition={isNew ? { ...SPRING, damping: 18 } : undefined}
            whileHover={inert || reduced ? undefined : { y: -4, scale: 1.04 }}
            whileTap={inert || reduced ? undefined : { scale: 0.96 }}
            style={{ transformStyle: "preserve-3d" }}
          >
            <button
              type="button"
              disabled={inert}
              onClick={() => onSelect(tile.label)}
              title={t(hint.key, hint.params)}
              className={cn(
                "arcade-key group relative flex w-full flex-col items-center gap-1.5 border bg-card px-3 py-4 transition-colors",
                "hover:border-primary/60",
                isSelected && "border-primary bg-primary/10 ring-2 ring-primary",
                isPlaced && "opacity-40",
                disabled && "pointer-events-none opacity-50",
              )}
            >
              <span className="font-display text-2xl leading-none tabular numeral-pop">
                {tile.label}
              </span>
              <span
                className={cn(
                  "flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide",
                  meta.tone,
                )}
              >
                <Icon className="size-3" />
                {tile.corporationId
                  ? corp(tile.corporationId).name
                  : t(`game.hints.effect.${EFFECT_KEY[tile.effect]}`)}
              </span>
              {isPlaced ? (
                <Badge
                  variant="secondary"
                  className="absolute -right-1 -top-2 h-5 px-1.5 text-[10px]"
                >
                  {t("common.labels.played")}
                </Badge>
              ) : null}

              {/* Sheen on the currently selected tile, so the choice reads as
                  the "live" one on a busy board. */}
              {isSelected ? (
                <span
                  aria-hidden
                  className="arcade-sheen arcade-sheen-run pointer-events-none absolute inset-0 rounded-[0.85rem]"
                />
              ) : null}
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}
