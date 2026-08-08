"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogIn, LogOut, Menu, Play } from "lucide-react";
import { useState } from "react";

import { signOutAction } from "@/app/(auth)/actions";
import { BrandMark } from "@/components/brand-mark";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useT } from "@/components/language-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

/** Parent menu with its own sub-menu, rendered after the flat NAV entries. */
const MASTER_DATA = {
  key: "masterData",
  items: [
    { href: "/master-data/users", key: "masterDataUsers" },
    { href: "/master-data/roles", key: "masterDataRoles" },
    { href: "/master-data/corporations", key: "masterDataCorporations" },
  ],
};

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
  const masterDataActive = pathname.startsWith("/master-data");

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

        {/*
          Nine top-level entries no longer fit at lg, so below xl the sheet
          takes over. The items are also pinned to one line: Indonesian labels
          are longer than the English ones and would otherwise wrap inside
          their own box and push the nav to double height.
        */}
        <nav className="ml-6 hidden items-center gap-0.5 xl:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                isActive(item.href) && "bg-secondary text-foreground",
              )}
            >
              {t(`nav.items.${item.key}`)}
            </Link>
          ))}

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className={cn(
                    "flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                    masterDataActive && "bg-secondary text-foreground",
                  )}
                />
              }
            >
              {t("nav.items.masterData")}
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {MASTER_DATA.items.map((item) => (
                <DropdownMenuItem
                  key={item.href}
                  render={<Link href={item.href} />}
                  className={cn(pathname.startsWith(item.href) && "bg-secondary")}
                >
                  {t(`nav.items.${item.key}`)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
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
              <span className="hidden max-w-[10rem] truncate text-xs font-medium text-muted-foreground xl:inline">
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
                  className="xl:hidden"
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

                <Accordion
                  defaultValue={masterDataActive ? ["master-data"] : []}
                  className="border-none"
                >
                  <AccordionItem value="master-data" className="border-none">
                    <AccordionTrigger className="rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground hover:no-underline">
                      {t("nav.items.masterData")}
                    </AccordionTrigger>
                    {/* AccordionContent underlines nested links for prose;
                        these are nav rows, so opt out at the same specificity. */}
                    <AccordionContent className="pb-0 [&_a]:no-underline">
                      <div className="flex flex-col gap-1 pl-3">
                        {MASTER_DATA.items.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className={cn(
                              "rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground",
                              pathname.startsWith(item.href) &&
                                "bg-secondary text-foreground",
                            )}
                          >
                            {t(`nav.items.${item.key}`)}
                          </Link>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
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
