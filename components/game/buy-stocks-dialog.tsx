"use client";

import { Minus, Plus, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Money } from "@/components/corp-chip";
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
import { Separator } from "@/components/ui/separator";
import { corp, MAX_STOCK_PURCHASE, type CorpId } from "@/lib/corporations";
import { quote } from "@/lib/price-chart";
import { cn } from "@/lib/utils";

export interface BuyableCorp {
  id: CorpId;
  size: number;
  stocksLeft: number;
}

export function BuyStocksDialog({
  open,
  onOpenChange,
  corps,
  wallet,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  corps: BuyableCorp[];
  wallet: number;
  onConfirm: (cart: Record<string, number>, total: number) => void;
}) {
  const t = useT();
  const [cart, setCart] = useState<Record<string, number>>({});

  useEffect(() => {
    if (open) setCart({});
  }, [open]);

  const { count, total } = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const c of corps) {
      const qty = cart[c.id] ?? 0;
      if (!qty) continue;
      count += qty;
      total += qty * (quote(corp(c.id).tier, c.size)?.price ?? 0);
    }
    return { count, total };
  }, [cart, corps]);

  const overdrawn = total > wallet;
  const remaining = MAX_STOCK_PURCHASE - count;

  const step = (id: CorpId, delta: number, max: number) =>
    setCart((prev) => {
      const next = Math.min(max, Math.max(0, (prev[id] ?? 0) + delta));
      return { ...prev, [id]: next };
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {t("game.buy.title")}
          </DialogTitle>
          <DialogDescription>{t("game.buy.description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-1">
          {corps.map((c) => {
            const meta = corp(c.id);
            const price = quote(meta.tier, c.size)?.price ?? 0;
            const qty = cart[c.id] ?? 0;
            const maxForRow = Math.min(qty + remaining, c.stocksLeft);
            const soldOut = c.stocksLeft === 0;

            return (
              <div
                key={c.id}
                className="flex items-center gap-3 rounded-lg px-1 py-2 hover:bg-muted/50"
              >
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-[10px] font-bold"
                  style={{ backgroundColor: meta.color, color: meta.ink }}
                >
                  {meta.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{meta.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("game.buy.rowLine", {
                      count: c.size,
                      price: `$${price.toLocaleString("en-US")}`,
                      tray: soldOut
                        ? t("game.buy.soldOut")
                        : t("game.buy.inTray", { count: c.stocksLeft }),
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-7"
                    disabled={qty === 0}
                    aria-label={t("game.buy.removeAria", { corp: meta.name })}
                    onClick={() => step(c.id, -1, maxForRow)}
                  >
                    <Minus className="size-3" />
                  </Button>
                  <span className="w-6 text-center text-sm font-semibold tabular">
                    {qty}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-7"
                    disabled={soldOut || remaining === 0}
                    aria-label={t("game.buy.addAria", { corp: meta.name })}
                    onClick={() => step(c.id, 1, maxForRow)}
                  >
                    <Plus className="size-3" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <Separator />

        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t("game.buy.selected")}</span>
            <span className="font-semibold tabular">
              {t("game.buy.selectedValue", {
                count,
                max: MAX_STOCK_PURCHASE,
              })}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t("game.buy.payable")}</span>
            <span
              className={cn("font-semibold", overdrawn && "text-destructive")}
            >
              <Money amount={total} />
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("game.buy.yourMoney")}</span>
            <Money amount={wallet} />
          </div>
        </div>

        {overdrawn ? (
          <p className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <TriangleAlert className="mt-px size-3.5 shrink-0" />
            {t("game.buy.overdrawn")}
          </p>
        ) : null}

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>
            {t("game.buy.buyNothing")}
          </DialogClose>
          <Button disabled={count === 0 || overdrawn} onClick={() => onConfirm(cart, total)}>
            {t("game.buy.pay")} <Money amount={total} className="ml-1" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
