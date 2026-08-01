"use client";

import { Check, Flag, X } from "lucide-react";

import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GAME_END_SIZE, SAFE_SIZE } from "@/lib/corporations";
import { cn } from "@/lib/utils";

export function EndGameDialog({
  open,
  onOpenChange,
  allSafe,
  largestCorp,
  isMyTurn,
  pending,
  onAnnounce,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allSafe: boolean;
  largestCorp: number;
  /** Only the player whose turn it is may announce. */
  isMyTurn: boolean;
  pending?: boolean;
  onAnnounce: () => void;
}) {
  const t = useT();
  const bigEnough = largestCorp >= GAME_END_SIZE;
  const canEnd = allSafe || bigEnough;

  const conditions = [
    {
      met: allSafe,
      label: t("game.endGame.condAllSafe", { size: SAFE_SIZE }),
    },
    {
      met: bigEnough,
      label: t("game.endGame.condLargest", {
        size: GAME_END_SIZE,
        current: largestCorp,
      }),
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {t("game.endGame.title")}
          </DialogTitle>
          <DialogDescription>{t("game.endGame.description")}</DialogDescription>
        </DialogHeader>

        <ul className="space-y-2">
          {conditions.map((c) => (
            <li
              key={c.label}
              className={cn(
                "flex items-start gap-2.5 rounded-lg border p-3 text-sm",
                c.met ? "border-emerald-500/40 bg-emerald-500/5" : "border-border",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                  c.met
                    ? "bg-emerald-600 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {c.met ? <Check className="size-3" /> : <X className="size-3" />}
              </span>
              <span className={cn(!c.met && "text-muted-foreground")}>{c.label}</span>
            </li>
          ))}
        </ul>

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>
            {t("game.endGame.keepPlaying")}
          </DialogClose>
          {canEnd ? (
            <Button disabled={!isMyTurn || pending} onClick={onAnnounce}>
              <Flag className="size-3.5" />
              {isMyTurn ? t("game.endGame.announce") : t("game.endGame.notYourTurn")}
            </Button>
          ) : (
            <Button disabled>
              <Flag className="size-3.5" />
              {t("game.endGame.notMet")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
