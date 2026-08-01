export const LOCALES = ["id", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "id";

/** Where the chosen language is remembered between visits. */
export const LOCALE_STORAGE_KEY = "acquire.locale";

export const LOCALE_META: Record<
  Locale,
  { label: string; short: string; flag: string; htmlLang: string }
> = {
  id: { label: "Bahasa Indonesia", short: "ID", flag: "🇮🇩", htmlLang: "id" },
  en: { label: "English", short: "EN", flag: "🇬🇧", htmlLang: "en" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Browser preference, used only when nothing has been stored yet. */
export function detectBrowserLocale(): Locale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag?.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}
