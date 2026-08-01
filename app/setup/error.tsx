"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";

import { useT } from "@/components/language-provider";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function SectionError({ reset }: { error: Error; reset: () => void }) {
  const t = useT();

  return (
    <PageShell width="narrow">
      <Card className="border-destructive/40">
        <CardContent className="flex flex-col items-center gap-4 py-14 text-center">
          <h1 className="font-display text-2xl">{t("errors.pageTitle")}</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t("errors.pageBody")}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={reset}>
              <RotateCcw className="size-3.5" />
              {t("errors.retry")}
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/games" />}>
              {t("games.title")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}
