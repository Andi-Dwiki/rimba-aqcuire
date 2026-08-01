"use client";

import { useLanguage } from "@/components/language-provider";
import { LOCALES, LOCALE_META } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Segmented ID / EN toggle. Switching is instant — no navigation, no reload.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t("common.language.label")}
      className={cn("flex items-center rounded-lg border p-0.5", className)}
    >
      {LOCALES.map((code) => {
        const meta = LOCALE_META[code];
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            aria-pressed={active}
            title={meta.label}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold transition-colors",
              active
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span aria-hidden className="text-[13px] leading-none">
              {meta.flag}
            </span>
            {meta.short}
            <span className="sr-only">{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}
