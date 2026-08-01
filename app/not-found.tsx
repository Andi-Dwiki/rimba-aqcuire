"use client";

import Link from "next/link";

import { useT } from "@/components/language-provider";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  const t = useT();

  return (
    <PageShell width="narrow">
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
          <span className="font-display text-6xl text-muted-foreground/50">1A</span>
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl">{t("notFound.title")}</h1>
            <p className="mx-auto max-w-sm text-sm text-muted-foreground">
              {t("notFound.body")}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button nativeButton={false} render={<Link href="/" />}>
              {t("common.actions.backHome")}
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/game" />}
            >
              {t("common.actions.gameTable")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}
