"use client";

import { Building2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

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
import { corp, type CorpId } from "@/lib/corporations";
import { cn } from "@/lib/utils";

export function FoundCorporationDialog({
  open,
  onOpenChange,
  available,
  newTiles,
  trayRemaining,
  onConfirm,
  pending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  available: CorpId[];
  newTiles: string[];
  /** Stock cards left in the tray, per corporation. */
  trayRemaining: Record<string, number>;
  onConfirm: (corpId: CorpId, hqTile: string) => void;
  pending?: boolean;
}) {
  const t = useT();
  const [picked, setPicked] = useState<CorpId | null>(null);
  const [hqTile, setHqTile] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPicked(null);
      setHqTile(newTiles[0] ?? null);
    }
  }, [open, newTiles]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {t("game.found.title")}
          </DialogTitle>
          <DialogDescription>{t("game.found.description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("game.found.availableLabel")}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {available.map((id) => {
                const c = corp(id);
                const left = trayRemaining[id] ?? 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPicked(id)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border p-3 text-left transition-all hover:border-primary/60",
                      picked === id && "border-primary ring-1 ring-primary",
                    )}
                  >
                    <span
                      className="flex size-9 items-center justify-center rounded-md"
                      style={{ backgroundColor: c.color, color: c.ink }}
                    >
                      <Building2 className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{c.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {t("game.found.corpTrayLine", {
                          industry: t(`corporations.${c.id}.industry`),
                          count: left,
                        })}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {available.length === 0 ? (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {t("game.found.noneLeft")}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("game.found.placeLabel")}
            </p>
            <div className="flex flex-wrap gap-2">
              {newTiles.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setHqTile(t)}
                  className={cn(
                    "rounded-md border px-3 py-2 font-display text-lg leading-none tabular transition-all hover:border-primary/60",
                    hqTile === t && "border-primary bg-primary/5 ring-1 ring-primary",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed">
              <span className="font-semibold">{t("game.found.bonusTitle")}</span>{" "}
              {t("game.found.bonusBody", {
                corp: picked
                  ? corp(picked).name
                  : t("game.found.bonusCorpFallback"),
              })}
            </p>
          </div>
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>
            {t("common.actions.cancel")}
          </DialogClose>
          <Button
            disabled={!picked || !hqTile || pending}
            onClick={() => picked && hqTile && onConfirm(picked, hqTile)}
          >
            {t("game.found.confirm", {
              corp: picked ? corp(picked).name : t("game.found.confirmFallback"),
            })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
