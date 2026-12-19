import type { Metadata } from "next";
import { Translations, type TextRow } from "@/components/admin/Translations";
import { getAdminDict } from "@/lib/admin/lang";
import { defaultDictionaries, locales } from "@/lib/i18n";
import { flatten } from "@/lib/i18n/texts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminDict()).nav.translations };
}

export default function TranslationsPage() {
  // Every text of the site with its default in each language, in the order of the English file.
  const flat = Object.fromEntries(locales.map((l) => [l, flatten(defaultDictionaries[l])])) as Record<(typeof locales)[number], Record<string, string>>;
  const keys = [...new Set(locales.flatMap((l) => Object.keys(flat[l])))];
  const rows: TextRow[] = keys.map((key) => ({
    key,
    section: key.split(".")[0],
    defaults: { en: flat.en[key], fr: flat.fr[key], ar: flat.ar[key] },
  }));
  return <Translations rows={rows} />;
}
