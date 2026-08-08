"use client";

import { Check, Coins, Hand, Layers } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { SPRING, motion, useReducedMotion } from "@/components/game-fx/motion";
import { useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";

const STEPS: { n: 1 | 2 | 3; key: string; icon: LucideIcon }[] = [
  { n: 1, key: "place", icon: Hand },
  { n: 2, key: "buy", icon: Coins },
  { n: 3, key: "draw", icon: Layers },
];

export function TurnTracker({
  phase,
  stocksBought,
  className,
}: {
  phase: 1 | 2 | 3;
  stocksBought: number;
  className?: string;
}) {
  const t = useT();
  const reduced = useReducedMotion();

  return (
    <ol className={cn("grid gap-2 sm:grid-cols-3", className)}>
      {STEPS.map((step) => {
        const done = step.n < phase;
        const active = step.n === phase;
        const Icon = done ? Check : step.icon;
        return (
          <motion.li
            key={step.n}
            layout={!reduced}
            transition={SPRING}
            className={cn(
              "relative flex items-start gap-3 overflow-hidden rounded-xl border px-3 py-2.5 transition-colors",
              active &&
                "border-primary/70 bg-primary/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_3px_0_color-mix(in_oklab,var(--primary)_45%,black)]",
              done && "border-border/70 bg-muted/50",
              !active && !done && "border-dashed border-border/70",
            )}
          >
            <motion.span
              className={cn(
                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                active &&
                  "bg-primary text-primary-foreground shadow-[0_2px_0_color-mix(in_oklab,var(--primary)_45%,black)]",
                done && "bg-foreground/80 text-background",
                !active && !done && "bg-muted text-muted-foreground",
              )}
              animate={active && !reduced ? { scale: [1, 1.12, 1] } : undefined}
              transition={
                active && !reduced
                  ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
                  : undefined
              }
            >
              <Icon className="size-3.5" strokeWidth={2.6} />
            </motion.span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-sm font-semibold leading-tight",
                  !active && !done && "text-muted-foreground",
                )}
              >
                {t(`game.steps.${step.key}.title`)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {step.n === 2
                  ? t("game.steps.buy.count", { count: stocksBought })
                  : t(`game.steps.${step.key}.hint`)}
              </p>
            </div>

            {/* Sheen marking the step the player is on. */}
            {active && !reduced ? (
              <span
                aria-hidden
                className="arcade-sheen arcade-sheen-run pointer-events-none absolute inset-0 rounded-xl"
              />
            ) : null}
          </motion.li>
        );
      })}
    </ol>
  );
}
