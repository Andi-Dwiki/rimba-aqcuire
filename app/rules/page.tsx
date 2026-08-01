"use client";

import { ArrowRight, BookMarked, Info, Table2, TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useLanguage } from "@/components/language-provider";
import { PageHeader, PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { CORPORATIONS, SPARE_BANNERS } from "@/lib/corporations";
import { GAME_CONTENTS } from "@/lib/reference";
import type { GameTerm, RuleSection } from "@/lib/rules-content";
import { cn } from "@/lib/utils";

const QUICK_LINKS = [
  { href: "/rules/info-card", icon: Table2, key: "infoCard" },
  { href: "/rules/two-player", icon: Users, key: "twoPlayer" },
  { href: "/tips", icon: BookMarked, key: "tips" },
];

export default function RulesPage() {
  const { t, tRaw } = useLanguage();
  const [query, setQuery] = useState("");

  const sections = tRaw<RuleSection[]>("rules.sections");
  const allTerms = tRaw<GameTerm[]>("rules.terms.items");
  const terms = allTerms.filter((entry) =>
    `${entry.term} ${entry.definition}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <PageShell width="wide">
      <PageHeader
        kicker={t("rules.kicker")}
        title={t("rules.title")}
        description={t("rules.description")}
        actions={
          <Button nativeButton={false} render={<Link href="/setup" />}>
            {t("common.actions.setUpGame")}
            <ArrowRight className="size-3.5" />
          </Button>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        {/* TOC */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <nav className="space-y-1">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {t("rules.tocTitle")}
            </p>
            {[
              { id: "contents", title: t("rules.contents.title") },
              { id: "terms", title: t("rules.terms.title") },
              ...sections.map((section) => ({
                id: section.id,
                title: section.title,
              })),
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="block rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {item.title}
              </a>
            ))}
          </nav>

          <Separator className="my-4" />

          <div className="space-y-1">
            {QUICK_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <l.icon className="size-3.5" />
                {t(`rules.quick.${l.key}`)}
              </Link>
            ))}
          </div>
        </aside>

        <div className="min-w-0 space-y-8">
          {/* Contents */}
          <section id="contents" className="scroll-mt-20">
            <SectionTitle
              kicker={t("rules.contents.kicker")}
              title={t("rules.contents.title")}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardContent>
                  <ul className="space-y-1.5 text-sm">
                    {GAME_CONTENTS.map((item) => (
                      <li
                        key={item.key}
                        className="flex items-center justify-between gap-3 border-b border-dashed border-border/70 pb-1.5 last:border-0"
                      >
                        <span className="text-muted-foreground">
                          {t(`rules.contents.items.${item.key}`)}
                        </span>
                        <span className="font-semibold tabular">{item.qty}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">
                    {t("rules.contents.corpsTitle")}
                  </CardTitle>
                  <CardDescription>
                    {t("rules.contents.corpsDescription")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {CORPORATIONS.map((c) => (
                      <span
                        key={c.id}
                        className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: c.color, color: c.ink }}
                      >
                        {c.name}
                        <span className="opacity-75">
                          {t("common.labels.tierShort", { tier: c.tier })}
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SPARE_BANNERS.map((b) => (
                      <span
                        key={b.name}
                        className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: b.color }}
                        />
                        {b.name} · {t("common.labels.spare")}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Terms */}
          <section id="terms" className="scroll-mt-20">
            <SectionTitle
              kicker={t("rules.terms.kicker")}
              title={t("rules.terms.title")}
            />
            <div className="mb-4 flex items-center gap-2">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("rules.terms.filterPlaceholder")}
                className="max-w-sm"
              />
              {query ? (
                <Button variant="ghost" size="sm" onClick={() => setQuery("")}>
                  {t("common.actions.clear")}
                </Button>
              ) : null}
            </div>

            {terms.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-10 text-center">
                  <p className="text-sm font-medium">
                    {t("rules.terms.emptyTitle", { query })}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("rules.terms.emptyBody")}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <dl className="grid gap-3 sm:grid-cols-2">
                {terms.map((entry) => (
                  <div key={entry.term} className="rounded-lg border p-4">
                    <dt className="text-sm font-semibold">{entry.term}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {entry.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          {/* Rule sections */}
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-20">
              <SectionTitle kicker={section.kicker} title={section.title} />
              <Card>
                <CardContent className="space-y-5">
                  {section.blocks.map((block, i) => (
                    <div key={i} className="space-y-2">
                      {block.heading ? (
                        <h3 className="font-display text-lg">{block.heading}</h3>
                      ) : null}
                      {block.body ? (
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {block.body}
                        </p>
                      ) : null}
                      {block.numbered ? (
                        <ol className="space-y-2">
                          {block.numbered.map((item, n) => (
                            <li key={n} className="flex gap-3 text-sm leading-relaxed">
                              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold tabular">
                                {n + 1}
                              </span>
                              <span className="text-muted-foreground">{item}</span>
                            </li>
                          ))}
                        </ol>
                      ) : null}
                      {block.bullets ? (
                        <ul className="space-y-2">
                          {block.bullets.map((item, n) => (
                            <li key={n} className="flex gap-3 text-sm leading-relaxed">
                              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/40" />
                              <span className="text-muted-foreground">{item}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {block.callout ? (
                        <p
                          className={cn(
                            "flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed",
                            block.callout.tone === "warn"
                              ? "border-amber-500/40 bg-amber-500/5"
                              : "border-primary/40 bg-primary/5",
                          )}
                        >
                          {block.callout.tone === "warn" ? (
                            <TriangleAlert className="mt-px size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <Info className="mt-px size-3.5 shrink-0 text-primary" />
                          )}
                          {block.callout.text}
                        </p>
                      ) : null}
                    </div>
                  ))}

                  {section.id === "bonuses" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false} render={<Link href="/rules/info-card" />}
                    >
                      {t("rules.openInfoCard")}
                      <ArrowRight className="size-3.5" />
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            </section>
          ))}

          <Card className="border-primary/40 bg-primary/5">
            <CardContent className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-xl">{t("rules.cta.title")}</p>
                <p className="text-sm text-muted-foreground">
                  {t("rules.cta.body")}
                </p>
              </div>
              <Button nativeButton={false} render={<Link href="/setup" />}>
                {t("common.actions.setUpGame")}
                <ArrowRight className="size-3.5" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-4 space-y-1">
      <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.14em]">
        {kicker}
      </Badge>
      <h2 className="font-display text-2xl tracking-tight sm:text-3xl">{title}</h2>
    </div>
  );
}
