"use client";

import {
  Banknote,
  Building2,
  Coins,
  Info,
  Layers,
  Merge,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { useEffect, useState } from "react";

import { useT } from "@/components/language-provider";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { LogEntry, LogKind } from "@/lib/game-types";
import { cn } from "@/lib/utils";

const ICONS: Record<LogKind, LucideIcon> = {
  place: Building2,
  found: Sparkles,
  buy: Coins,
  merge: Merge,
  bonus: Banknote,
  draw: Layers,
  note: Info,
};

const TONES: Record<LogKind, string> = {
  place: "bg-muted text-foreground",
  found: "bg-primary/15 text-primary",
  buy: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  merge: "bg-amber-500/20 text-amber-700 dark:text-amber-400",
  bonus: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  draw: "bg-muted text-muted-foreground",
  note: "bg-destructive/10 text-destructive",
};

export function ActivityLog({
  entries,
  className,
}: {
  entries: LogEntry[];
  className?: string;
}) {
  const t = useT();

  // Re-render every half minute so "2 minutes ago" keeps up. `now` starts at the
  // render time and only advances on the client, and the timestamp element is
  // marked suppressHydrationWarning because the server and the browser can land
  // either side of a minute boundary.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  /** Relative time from a timestamp, using the existing time keys. */
  const relative = (iso: string) => {
    const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
    if (minutes < 1) return t("common.time.justNow");
    if (minutes < 60) return t("common.time.minutesAgo", { count: minutes });
    const hours = Math.round(minutes / 60);
    if (hours < 24) return t("common.time.hoursAgo", { count: hours });
    return t("common.time.daysAgo", { count: Math.round(hours / 24) });
  };

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-10 text-center">
        <Layers className="size-6 text-muted-foreground" />
        <p className="text-sm font-medium">{t("game.activity.emptyTitle")}</p>
        <p className="max-w-[16rem] text-xs text-muted-foreground">
          {t("game.activity.emptyBody")}
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className={cn("h-[19rem] pr-3", className)}>
      <ol className="space-y-3">
        {entries.map((e) => {
          const Icon = ICONS[e.kind];
          return (
            <li key={e.id} className="flex gap-2.5">
              <span
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                  TONES[e.kind],
                )}
              >
                <Icon className="size-3.5" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm leading-snug">
                  {e.playerName ? (
                    <span className="font-semibold">{e.playerName} </span>
                  ) : null}
                  <span className="text-muted-foreground">
                    {t(e.messageKey, e.messageParams ?? undefined)}
                  </span>
                </p>
                {e.detailKey ? (
                  <p className="text-xs text-muted-foreground/80">
                    {t(e.detailKey, e.detailParams ?? undefined)}
                  </p>
                ) : null}
                <time
                  dateTime={e.createdAt}
                  suppressHydrationWarning
                  className="block text-[10px] uppercase tracking-wide text-muted-foreground/70"
                >
                  {relative(e.createdAt)}
                </time>
              </div>
            </li>
          );
        })}
      </ol>
    </ScrollArea>
  );
}
