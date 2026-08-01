"use client";

import { Building2 } from "lucide-react";

import { useT } from "@/components/language-provider";
import {
  BOARD_COLS,
  BOARD_ROWS,
  type BoardMap,
  type TileId,
} from "@/lib/board";
import { corp, type CorpId } from "@/lib/corporations";
import { cn } from "@/lib/utils";

export type BoardDensity = "sm" | "md";

interface GameBoardProps {
  board: BoardMap;
  /** Tiles in the active player's hand that can legally be placed. */
  playable?: TileId[];
  selected?: TileId | null;
  onSpaceClick?: (tile: TileId) => void;
  density?: BoardDensity;
  className?: string;
  /** Sizes per corporation, used for the hover title text. */
  sizes?: Partial<Record<CorpId, number>>;
}

export function GameBoard({
  board,
  playable = [],
  selected = null,
  onSpaceClick,
  density = "md",
  className,
  sizes = {},
}: GameBoardProps) {
  const playableSet = new Set(playable);

  return (
    <div className={cn("w-full", className)}>
      <div
        className="grid gap-[3px] sm:gap-1"
        style={{
          gridTemplateColumns: `minmax(0.7rem,1.1rem) repeat(${BOARD_COLS}, minmax(0,1fr))`,
        }}
      >
        <span aria-hidden />
        {Array.from({ length: BOARD_COLS }, (_, i) => (
          <span
            key={`col-${i}`}
            className="pb-0.5 text-center text-[9px] font-semibold tabular text-muted-foreground sm:text-[10px]"
          >
            {i + 1}
          </span>
        ))}

        {BOARD_ROWS.map((row) => (
          <BoardRow
            key={row}
            row={row}
            board={board}
            playableSet={playableSet}
            selected={selected}
            onSpaceClick={onSpaceClick}
            density={density}
            sizes={sizes}
          />
        ))}
      </div>
    </div>
  );
}

function BoardRow({
  row,
  board,
  playableSet,
  selected,
  onSpaceClick,
  density,
  sizes,
}: {
  row: string;
  board: BoardMap;
  playableSet: Set<TileId>;
  selected: TileId | null;
  onSpaceClick?: (tile: TileId) => void;
  density: BoardDensity;
  sizes: Partial<Record<CorpId, number>>;
}) {
  return (
    <>
      <span className="flex items-center justify-center text-[9px] font-semibold text-muted-foreground sm:text-[10px]">
        {row}
      </span>
      {Array.from({ length: BOARD_COLS }, (_, i) => {
        const id = `${i + 1}${row}`;
        return (
          <BoardSpace
            key={id}
            id={id}
            tile={board[id]}
            playable={playableSet.has(id)}
            selected={selected === id}
            onClick={onSpaceClick}
            density={density}
            sizes={sizes}
          />
        );
      })}
    </>
  );
}

function BoardSpace({
  id,
  tile,
  playable,
  selected,
  onClick,
  density,
  sizes,
}: {
  id: TileId;
  tile: BoardMap[string] | undefined;
  playable: boolean;
  selected: boolean;
  onClick?: (tile: TileId) => void;
  density: BoardDensity;
  sizes: Partial<Record<CorpId, number>>;
}) {
  const t = useT();
  const owner = tile?.owner;
  const isCorp = owner && owner !== "unincorporated";
  const c = isCorp ? corp(owner as CorpId) : null;
  const interactive = Boolean(onClick) && (playable || selected);

  const size = c ? sizes[c.id] : undefined;
  const title = c
    ? (size
        ? t("game.board.space.corpSized", { tile: id, corp: c.name, count: size })
        : t("game.board.space.corp", { tile: id, corp: c.name })) +
      (tile?.hq ? t("game.board.space.hqSuffix") : "")
    : tile
      ? t("game.board.space.unincorporated", { tile: id })
      : playable
        ? t("game.board.space.inHand", { tile: id })
        : t("game.board.space.empty", { tile: id });

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={!interactive}
      onClick={interactive ? () => onClick?.(id) : undefined}
      className={cn(
        "relative flex aspect-square items-center justify-center rounded-[3px] border text-[8px] font-semibold leading-none transition-all sm:rounded-[4px] sm:text-[10px]",
        density === "sm" && "text-[7px] sm:text-[9px]",
        !tile &&
          "border-dashed border-border/70 bg-muted/40 text-muted-foreground/60",
        tile?.owner === "unincorporated" &&
          "border-transparent bg-zinc-500 text-white shadow-sm dark:bg-zinc-400 dark:text-zinc-900",
        isCorp && "border-black/10 text-white shadow-sm dark:border-white/10",
        playable &&
          !tile &&
          "cursor-pointer border-solid border-primary/60 bg-primary/10 text-primary hover:bg-primary/20",
        selected && "ring-2 ring-primary ring-offset-1 ring-offset-background",
        tile?.fresh && "ring-2 ring-primary ring-offset-1 ring-offset-background",
        tile?.pending &&
          "animate-pulse border-solid border-primary! bg-primary/25! text-primary!",
      )}
      style={
        c
          ? { backgroundColor: c.color, color: c.ink }
          : undefined
      }
    >
      {tile?.hq ? (
        <span className="flex flex-col items-center gap-px">
          <Building2 className="size-2.5 sm:size-3" strokeWidth={2.6} />
        </span>
      ) : (
        <span className={cn(!tile && "opacity-70")}>{id}</span>
      )}

      {tile?.hq ? (
        <span className="absolute inset-0 rounded-[3px] ring-2 ring-inset ring-white/70 sm:rounded-[4px] dark:ring-black/40" />
      ) : null}
    </button>
  );
}
