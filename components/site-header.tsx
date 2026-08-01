"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, Menu, Play } from "lucide-react";
import { useState } from "react";

import { signOutAction } from "@/app/(auth)/actions";
import { BrandMark } from "@/components/brand-mark";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useT } from "@/components/language-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/games", key: "games" },
  { href: "/setup", key: "newGame" },
  { href: "/game", key: "gameTable" },
  { href: "/game/merger", key: "merger" },
  { href: "/game/end", key: "end" },
  { href: "/rules", key: "rules" },
  { href: "/rules/info-card", key: "infoCard" },
  { href: "/tips", key: "tips" },
];

export function SiteHeader({
  user,
}: {
  user: { name?: string | null; email?: string | null } | null;
}) {
  const pathname = usePathname();
  const t = useT();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark />
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg tracking-tight">Acquire</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {t("nav.brandTagline")}
            </span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                isActive(item.href) && "bg-secondary text-foreground",
              )}
            >
              {t(`nav.items.${item.key}`)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          {user ? (
            <>
              <Button
                size="sm"
                className="hidden sm:inline-flex"
                nativeButton={false}
                render={<Link href="/game" />}
              >
                <Play className="size-3.5" />
                {t("common.actions.resumeTable")}
              </Button>
              <span className="hidden max-w-[10rem] truncate text-xs font-medium text-muted-foreground lg:inline">
                {user.name ?? user.email}
              </span>
              <form action={signOutAction} className="hidden sm:block">
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  aria-label={t("auth.signOut")}
                  title={t("auth.signOut")}
                >
                  <LogOut className="size-4" />
                </Button>
              </form>
            </>
          ) : (
            <Button
              size="sm"
              className="hidden sm:inline-flex"
              nativeButton={false}
              render={<Link href="/login" />}
            >
              <LogIn className="size-3.5" />
              {t("auth.login")}
            </Button>
          )}
          <LanguageSwitcher className="hidden sm:flex" />
          <ThemeToggle />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label={t("common.menu.open")}
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="font-display text-xl">Acquire</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                {[{ href: "/", key: "home" }, ...NAV].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground",
                      isActive(item.href) && "bg-secondary text-foreground",
                    )}
                  >
                    {t(`nav.items.${item.key}`)}
                  </Link>
                ))}
              </nav>
              <div className="mt-4 border-t px-4 pt-4">
                {user ? (
                  <form action={signOutAction} className="mb-4">
                    <Button type="submit" variant="outline" className="w-full">
                      <LogOut className="size-3.5" />
                      {t("auth.signOut")}
                    </Button>
                  </form>
                ) : (
                  <Button
                    className="mb-4 w-full"
                    nativeButton={false}
                    render={<Link href="/login" />}
                  >
                    <LogIn className="size-3.5" />
                    {t("auth.login")}
                  </Button>
                )}
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t("common.language.label")}
                </p>
                <LanguageSwitcher className="w-fit" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
