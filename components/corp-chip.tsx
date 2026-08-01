"use client";

import { Lock } from "lucide-react";

import { useT } from "@/components/language-provider";
import { corp, type CorpId } from "@/lib/corporations";
import { cn } from "@/lib/utils";

export function CorpSwatch({
  id,
  className,
}: {
  id: CorpId;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-block size-3 shrink-0 rounded-[3px]", className)}
      style={{ backgroundColor: corp(id).color }}
    />
  );
}

export function CorpChip({
  id,
  size,
  safe,
  className,
  showIndustry,
}: {
  id: CorpId;
  size?: number;
  safe?: boolean;
  className?: string;
  showIndustry?: boolean;
}) {
  const c = corp(id);
  const t = useT();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-2.5 py-1 text-xs font-semibold",
        className,
      )}
    >
      <CorpSwatch id={id} />
      <span>{c.name}</span>
      {showIndustry ? (
        <span className="font-normal text-muted-foreground">
          {t(`corporations.${id}.industry`)}
        </span>
      ) : null}
      {size !== undefined ? (
        <span className="tabular font-normal text-muted-foreground">
          {t("common.labels.tiles", { count: size })}
        </span>
      ) : null}
      {safe ? <Lock className="size-3 text-muted-foreground" /> : null}
    </span>
  );
}

export function Money({
  amount,
  className,
  signed,
}: {
  amount: number;
  className?: string;
  signed?: boolean;
}) {
  const sign = signed && amount > 0 ? "+" : amount < 0 ? "−" : "";
  return (
    <span className={cn("tabular", className)}>
      {sign}${Math.abs(amount).toLocaleString("en-US")}
    </span>
  );
}
