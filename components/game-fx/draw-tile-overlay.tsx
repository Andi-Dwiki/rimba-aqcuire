"use client";

import { AnimatePresence } from "framer-motion";

import { motion, useReducedMotion } from "@/components/game-fx/motion";
import { useT } from "@/components/language-provider";

/**
 * The moment before a drawn tile is revealed — Acquire's equivalent of a dice
 * roll, since the bag is what randomises here.
 *
 * This is a pure overlay: it shows while the existing draw action is in
 * flight and disappears when it resolves. It does not decide anything, does
 * not delay the request, and the tile it reveals is whatever the server sent.
 */
export function DrawTileOverlay({ active }: { active: boolean }) {
  const t = useT();
  const reduced = useReducedMotion();

  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          key="draw"
          className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center bg-background/55 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <motion.div
            className="flex flex-col items-center gap-4"
            initial={reduced ? false : { scale: 0.8, y: 10 }}
            animate={reduced ? undefined : { scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            {/* The bag, shaking. */}
            <motion.div
              className="relative flex size-28 items-end justify-center"
              animate={
                reduced
                  ? undefined
                  : { rotate: [0, -7, 6, -5, 4, 0], x: [0, -4, 4, -3, 2, 0] }
              }
              transition={{ duration: 0.75, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className="absolute bottom-0 h-20 w-24 rounded-b-[2.2rem] rounded-t-xl bg-gradient-to-b from-amber-700 to-amber-900 shadow-[inset_0_2px_0_rgb(255_255_255/0.25),0_10px_20px_-6px_rgb(0_0_0/0.6)]" />
              <span className="absolute bottom-[4.6rem] h-4 w-14 rounded-full bg-amber-950/80" />
              <span className="absolute bottom-[4.9rem] h-1.5 w-16 rounded-full bg-amber-200/70" />

              {/* Tiles tumbling out. */}
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="absolute size-6 rounded-md border border-black/30 bg-card shadow-md"
                  animate={
                    reduced
                      ? undefined
                      : {
                          y: [-6, -46, -6],
                          x: [0, (i - 1) * 30, 0],
                          rotate: [0, 220 * (i + 1), 0],
                          opacity: [0, 1, 0],
                        }
                  }
                  transition={{
                    duration: 1.05,
                    repeat: Infinity,
                    delay: i * 0.18,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </motion.div>

            <p className="font-display text-lg">{t("game.turn.drawing")}</p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
