"use client";

import { Building2, CircleSlash, Merge, MoveRight, Sparkles } from "lucide-react";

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

  return (
    <div className="flex flex-wrap gap-2">
      {tiles.map((tile) => {
        const hint = hintFor(tile);
        const meta = EFFECT_META[tile.effect];
        const Icon = meta.icon;
        const isPlaced = placedTile === tile.label;
        const isSelected = selected === tile.label;

        return (
          <button
            key={tile.label}
            type="button"
            disabled={disabled || isPlaced || tile.effect === "ILLEGAL"}
            onClick={() => onSelect(tile.label)}
            title={t(hint.key, hint.params)}
            className={cn(
              "group relative flex min-w-[4.5rem] flex-1 flex-col items-center gap-1 rounded-lg border bg-card px-2.5 py-3 transition-all sm:flex-none",
              "hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md",
              isSelected &&
                "-translate-y-0.5 border-primary bg-primary/5 shadow-md ring-1 ring-primary",
              isPlaced && "opacity-40 hover:translate-y-0 hover:shadow-none",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            <span className="font-display text-xl leading-none tabular">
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
          </button>
        );
      })}
    </div>
  );
}
