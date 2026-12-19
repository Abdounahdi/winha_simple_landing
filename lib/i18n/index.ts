import type { Locale } from "./config";
import en, { type Dictionary } from "./dictionaries/en";
import fr from "./dictionaries/fr";
import ar from "./dictionaries/ar";

/** The texts as written in the code. The site shows them with the backoffice edits on top (see ./server). */
export const defaultDictionaries: Record<Locale, Dictionary> = { en, fr, ar };

export type { Dictionary };
export * from "./config";
