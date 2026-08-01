"use client";

import { LayoutGrid, Users } from "lucide-react";
import Link from "next/link";

import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BOARD_COLS, BOARD_ROWS } from "@/lib/board";

/** Static skeleton shown while a table is being dealt. */
export function TableSkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${BOARD_COLS}, minmax(0,1fr))` }}
          >
            {Array.from({ length: BOARD_COLS * BOARD_ROWS.length }, (_, i) => (
              <Skeleton key={i} className="aspect-square rounded-[4px]" />
            ))}
          </div>
          <div className="flex gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-16 flex-1 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-28" />
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-32" />
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-10 rounded-md" />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** Nothing set up yet. */
export function TableEmptyState() {
  const t = useT();
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
          <LayoutGrid className="size-6 text-muted-foreground" />
        </span>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl">{t("game.empty.title")}</h2>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            {t("game.empty.body")}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button nativeButton={false} render={<Link href="/setup" />}>
              <Users className="size-3.5" />
              {t("common.actions.setUpGame")}
            </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/rules" />}>
            {t("common.actions.readRules")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
