"use client";

import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { useT } from "@/components/language-provider";

export function SiteFooter() {
  const t = useT();

  const columns = [
    {
      title: t("footer.play.title"),
      links: [
        { href: "/setup", label: t("footer.play.setup") },
        { href: "/game", label: t("footer.play.table") },
        { href: "/game/end", label: t("footer.play.end") },
      ],
    },
    {
      title: t("footer.reference.title"),
      links: [
        { href: "/rules", label: t("footer.reference.rules") },
        { href: "/rules/info-card", label: t("footer.reference.infoCard") },
        { href: "/rules/two-player", label: t("footer.reference.twoPlayer") },
      ],
    },
    {
      title: t("footer.strategy.title"),
      links: [
        { href: "/tips", label: t("footer.strategy.tips") },
        { href: "/rules#end-of-game", label: t("footer.strategy.ending") },
      ],
    },
  ];

  return (
    <footer className="mt-16 border-t border-border/80">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm space-y-3">
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-6" />
            <span className="font-display text-base">Acquire · Saxon City</span>
          </div>
          <p className="text-sm text-muted-foreground">{t("footer.blurb")}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title} className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {column.title}
              </p>
              {column.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block text-muted-foreground hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-border/60">
        <p className="mx-auto w-full max-w-[1400px] px-4 py-4 text-xs text-muted-foreground sm:px-6">
          {t("footer.legal")}
        </p>
      </div>
    </footer>
  );
}
