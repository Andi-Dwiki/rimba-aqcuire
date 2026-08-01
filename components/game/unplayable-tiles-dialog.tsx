"use client";

import { CircleSlash, Info } from "lucide-react";

import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import type { UnplayableTile } from "@/lib/game-types";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function UnplayableTilesDialog({
  open,
  onOpenChange,
  tiles,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tiles: UnplayableTile[];
  onConfirm: () => void;
}) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {t("game.unplayable.title")}
          </DialogTitle>
          <DialogDescription>{t("game.unplayable.description")}</DialogDescription>
        </DialogHeader>

        {tiles.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <CircleSlash className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">
              {t("game.unplayable.emptyTitle")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("game.unplayable.emptyBody")}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {tiles.map((tile) => (
              <li
                key={tile.label}
                className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/40 font-display text-lg tabular">
                  {tile.label}
                </span>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("game.unplayableReason", tile.params)}
                </p>
              </li>
            ))}
          </ul>
        )}

        <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" />
          {t("game.unplayable.note")}
        </p>

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>
            {t("game.unplayable.keep")}
          </DialogClose>
          <Button disabled={tiles.length === 0} onClick={onConfirm}>
            {t("game.unplayable.setAside", { count: tiles.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
