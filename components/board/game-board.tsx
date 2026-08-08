"use client";

import { Building2 } from "lucide-react";

import { motion, useReducedMotion } from "@/components/game-fx/motion";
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

/**
 * Visual treatment. "flat" is the original look and stays the default so the
 * home hero, the merger screen and the results screen are unaffected; the game
 * table opts into "arcade". This changes rendering only — spaces, labels,
 * click targets and callbacks are identical in both.
 */
export type BoardChrome = "flat" | "arcade";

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
  chrome?: BoardChrome;
}

export function GameBoard({
  board,
  playable = [],
  selected = null,
  onSpaceClick,
  density = "md",
  className,
  sizes = {},
  chrome = "flat",
}: GameBoardProps) {
  const playableSet = new Set(playable);
  const reduced = useReducedMotion();
  const arcade = chrome === "arcade";

  const grid = (
    <div
      className={cn("grid gap-[3px] sm:gap-1", arcade && "gap-[3px] sm:gap-1.5")}
      style={{
        gridTemplateColumns: `minmax(0.7rem,1.1rem) repeat(${BOARD_COLS}, minmax(0,1fr))`,
      }}
    >
      <span aria-hidden />
      {Array.from({ length: BOARD_COLS }, (_, i) => (
        <span
          key={`col-${i}`}
          className={cn(
            "pb-0.5 text-center text-[9px] font-semibold tabular text-muted-foreground sm:text-[10px]",
            arcade && "text-foreground/50",
          )}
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
          arcade={arcade}
          reduced={Boolean(reduced)}
        />
      ))}
    </div>
  );

  if (!arcade) {
    return <div className={cn("w-full", className)}>{grid}</div>;
  }

  // A shallow tilt only — enough to read as a physical slab without skewing
  // the 100 labelled tap targets out of alignment.
  return (
    <div className={cn("w-full", className)} style={{ perspective: "1400px" }}>
      <div
        className="arcade-slab bg-card/70 p-2.5 sm:p-3.5"
        style={
          reduced
            ? undefined
            : { transform: "rotateX(7deg)", transformStyle: "preserve-3d" }
        }
      >
        {grid}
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
  arcade,
  reduced,
}: {
  row: string;
  board: BoardMap;
  playableSet: Set<TileId>;
  selected: TileId | null;
  onSpaceClick?: (tile: TileId) => void;
  density: BoardDensity;
  sizes: Partial<Record<CorpId, number>>;
  arcade: boolean;
  reduced: boolean;
}) {
  return (
    <>
      <span
        className={cn(
          "flex items-center justify-center text-[9px] font-semibold text-muted-foreground sm:text-[10px]",
          arcade && "text-foreground/50",
        )}
      >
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
            arcade={arcade}
            reduced={reduced}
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
  arcade,
  reduced,
}: {
  id: TileId;
  tile: BoardMap[string] | undefined;
  playable: boolean;
  selected: boolean;
  onClick?: (tile: TileId) => void;
  density: BoardDensity;
  sizes: Partial<Record<CorpId, number>>;
  arcade: boolean;
  reduced: boolean;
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

  const button = (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={!interactive}
      onClick={interactive ? () => onClick?.(id) : undefined}
      className={cn(
        "relative flex aspect-square w-full items-center justify-center rounded-[3px] border text-[8px] font-semibold leading-none transition-all sm:rounded-[4px] sm:text-[10px]",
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
        // Arcade: give every occupied square a bottom face so it reads as a
        // chip standing on the board, and thicken the corners.
        arcade && "rounded-[5px] sm:rounded-[7px]",
        arcade && Boolean(tile) && "border-black/20 dark:border-black/40",
        arcade && playable && !tile && "border-2 bg-primary/15",
      )}
      style={{
        ...(c ? { backgroundColor: c.color, color: c.ink } : undefined),
        ...(arcade && tile
          ? {
              boxShadow: tile.hq
                ? "inset 0 1px 0 rgb(255 255 255 / 0.45), 0 4px 0 rgb(0 0 0 / 0.42), 0 7px 12px -4px rgb(0 0 0 / 0.55)"
                : "inset 0 1px 0 rgb(255 255 255 / 0.32), 0 2px 0 rgb(0 0 0 / 0.34), 0 4px 8px -3px rgb(0 0 0 / 0.42)",
            }
          : undefined),
      }}
    >
      {tile?.hq ? (
        <span className="flex flex-col items-center gap-px">
          <Building2
            className={cn("size-2.5 sm:size-3", arcade && "drop-shadow-[0_1px_0_rgb(0_0_0/0.4)]")}
            strokeWidth={2.6}
          />
        </span>
      ) : (
        <span className={cn(!tile && "opacity-70", arcade && tile && "numeral-pop text-[7px] sm:text-[9px]")}>
          {id}
        </span>
      )}

      {tile?.hq ? (
        <span
          className={cn(
            "absolute inset-0 rounded-[3px] ring-2 ring-inset ring-white/70 sm:rounded-[4px] dark:ring-black/40",
            arcade && "rounded-[5px] sm:rounded-[7px]",
          )}
        />
      ) : null}

      {/* Pulsing halo behind a square awaiting confirmation. */}
      {arcade && tile?.pending && !reduced ? (
        <span
          aria-hidden
          className="arcade-halo pointer-events-none absolute -inset-1 -z-10 rounded-[8px] bg-primary/45 blur-[3px]"
        />
      ) : null}

      {/* Steady glow marking a square this player can legally play. */}
      {arcade && playable && !tile ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[5px] ring-1 ring-inset ring-primary/50 sm:rounded-[7px]"
        />
      ) : null}
    </button>
  );

  if (!arcade) return button;

  // Newly placed tiles drop in and squash on landing; everything else renders
  // statically so redraws stay cheap on a 100-square grid.
  const landing = Boolean(tile?.fresh) && !reduced;

  return (
    <motion.div
      className="relative w-full"
      initial={landing ? { scale: 0.4, y: -22, opacity: 0 } : false}
      animate={
        landing
          ? { scale: [0.4, 1.18, 0.94, 1], y: [-22, 0, 0, 0], opacity: 1 }
          : undefined
      }
      transition={landing ? { duration: 0.52, times: [0, 0.5, 0.75, 1] } : undefined}
      whileHover={interactive && !reduced ? { scale: 1.14, zIndex: 20 } : undefined}
      whileTap={interactive && !reduced ? { scale: 0.92 } : undefined}
    >
      {button}
      {landing ? (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[7px] ring-2 ring-primary"
          initial={{ opacity: 0.9, scale: 1 }}
          animate={{ opacity: 0, scale: 2.1 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.16 }}
        />
      ) : null}
    </motion.div>
  );
}
