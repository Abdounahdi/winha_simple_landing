// Server only: the site's texts, with the edits made in the backoffice's Translations tab.

import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import { defaultDictionaries, type Dictionary, type Locale } from "./index";
import { applyTexts } from "./texts";

/** Texts edited in the backoffice for one language. Never throws: falls back to none. */
const getEdits = cache(async (locale: Locale): Promise<Record<string, string>> => {
  try {
    const { data, error } = await publicClient().rpc("site_translations", { p_lang: locale });
    if (error) throw error;
    return (data ?? {}) as Record<string, string>;
  } catch (e) {
    console.error("[site_translations]", e);
    return {};
  }
});

export const getDictionary = cache(async (locale: Locale): Promise<Dictionary> => applyTexts(defaultDictionaries[locale], await getEdits(locale)));
