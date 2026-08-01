"use client";

import { Check, Coins, Hand, Layers } from "lucide-react";
import type { LucideIcon } from "lucide-react";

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

  return (
    <ol className={cn("grid gap-2 sm:grid-cols-3", className)}>
      {STEPS.map((step) => {
        const done = step.n < phase;
        const active = step.n === phase;
        const Icon = done ? Check : step.icon;
        return (
          <li
            key={step.n}
            className={cn(
              "flex items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors",
              active && "border-primary/60 bg-primary/5",
              done && "border-border/70 bg-muted/50",
              !active && !done && "border-dashed border-border/70",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                active && "bg-primary text-primary-foreground",
                done && "bg-foreground/80 text-background",
                !active && !done && "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" strokeWidth={2.6} />
            </span>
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
          </li>
        );
      })}
    </ol>
  );
}
