import en from "@/messages/en.json";
import id from "@/messages/id.json";

import type { Locale } from "./config";

/** The Indonesian file is the source of truth for the key tree. */
export type Messages = typeof id;

export const MESSAGES: Record<Locale, Messages> = {
  id,
  en: en as Messages,
};
