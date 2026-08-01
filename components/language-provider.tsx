"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  DEFAULT_LOCALE,
  detectBrowserLocale,
  isLocale,
  LOCALE_META,
  LOCALE_STORAGE_KEY,
  type Locale,
} from "@/lib/i18n/config";
import { MESSAGES } from "@/lib/i18n/messages";

/** Values interpolated into a message: `{name} placed {tile}`. */
export type TranslationValues = Record<string, string | number>;

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Translate a dot-path key, e.g. t("game.turn.title", { name: "Liz" }). */
  t: (key: string, values?: TranslationValues) => string;
  /** Read a non-string branch (array or object) for list-shaped content. */
  tRaw: <T>(key: string) => T;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function lookup(source: unknown, key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>((node, part) =>
      node && typeof node === "object"
        ? (node as Record<string, unknown>)[part]
        : undefined,
    source);
}

function interpolate(template: string, values?: TranslationValues): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Starts on the default locale so the server-rendered markup and the first
  // client render agree; the stored choice is applied before the first paint.
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useIsomorphicLayoutEffect(() => {
    let next: Locale;
    try {
      const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      next = isLocale(stored) ? stored : detectBrowserLocale();
    } catch {
      next = detectBrowserLocale();
    }
    setLocaleState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = LOCALE_META[locale].htmlLang;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Private browsing or a full quota — the choice just won't persist.
    }
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const t = (key: string, values?: TranslationValues) => {
      const hit = lookup(MESSAGES[locale], key) ?? lookup(MESSAGES[DEFAULT_LOCALE], key);
      if (typeof hit === "string") return interpolate(hit, values);
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[i18n] missing string for "${key}" (${locale})`);
      }
      return key;
    };

    const tRaw = <T,>(key: string): T => {
      const hit = lookup(MESSAGES[locale], key) ?? lookup(MESSAGES[DEFAULT_LOCALE], key);
      if (hit === undefined && process.env.NODE_ENV !== "production") {
        console.warn(`[i18n] missing branch for "${key}" (${locale})`);
      }
      return hit as T;
    };

    return { locale, setLocale, t, tRaw };
  }, [locale, setLocale]);

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used inside <LanguageProvider>");
  }
  return ctx;
}

/** Shorthand for components that only need the translate function. */
export function useT() {
  return useLanguage().t;
}
