"use client";

import { motion, useReducedMotion } from "@/components/game-fx/motion";
import { useT } from "@/components/language-provider";
import { BOARD_COLS, BOARD_ROWS } from "@/lib/board";

const TOTAL = BOARD_COLS * BOARD_ROWS.length;

/**
 * Loading state for the game table: the board builds itself square by square
 * in a diagonal sweep instead of showing flat grey skeletons.
 *
 * Purely cosmetic — it renders while the server reads the table and is
 * replaced by the real board the moment that resolves.
 */
export function BoardLoader() {
  const t = useT();
  const reduced = useReducedMotion();

  return (
    <div className="flex flex-col items-center gap-6 py-10">
      <div className="w-full max-w-2xl" style={{ perspective: "1400px" }}>
        <div
          className="arcade-slab bg-card/70 p-4"
          style={reduced ? undefined : { transform: "rotateX(7deg)" }}
        >
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${BOARD_COLS}, minmax(0,1fr))` }}
          >
            {Array.from({ length: TOTAL }, (_, i) => {
              const col = i % BOARD_COLS;
              const row = Math.floor(i / BOARD_COLS);
              // Diagonal wave, so the board fills like it is being dealt.
              const delay = (col + row) * 0.045;
              return (
                <motion.span
                  key={i}
                  className="aspect-square rounded-[5px] bg-muted/70 shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_2px_0_rgb(0_0_0/0.28)]"
                  initial={reduced ? false : { opacity: 0.15, scale: 0.75 }}
                  animate={
                    reduced
                      ? undefined
                      : { opacity: [0.15, 0.85, 0.15], scale: [0.75, 1, 0.75] }
                  }
                  transition={
                    reduced
                      ? undefined
                      : {
                          duration: 1.9,
                          repeat: Infinity,
                          delay: delay % 1.9,
                          ease: "easeInOut",
                        }
                  }
                />
              );
            })}
          </div>
        </div>
      </div>

      <motion.p
        className="font-display text-lg"
        animate={reduced ? undefined : { opacity: [0.55, 1, 0.55] }}
        transition={reduced ? undefined : { duration: 1.6, repeat: Infinity }}
      >
        {t("game.board.dealing")}
      </motion.p>
    </div>
  );
}
