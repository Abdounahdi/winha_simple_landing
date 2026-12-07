"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, useTransition } from "react";
import { makeFormat, type Format } from "@/lib/admin/format";
import { ADMIN_LANG_COOKIE, adminDicts, type AdminDict, type AdminLang } from "@/lib/admin/i18n";

type Ctx = { lang: AdminLang; t: AdminDict; f: Format };
const I18nContext = createContext<Ctx>({ lang: "en", t: adminDicts.en, f: makeFormat("en", adminDicts.en) });

export const useT = () => useContext(I18nContext);

export function I18nProvider({ lang, children }: { lang: AdminLang; children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, t: adminDicts[lang], f: makeFormat(lang, adminDicts[lang]) }), [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** EN | FR pill. Saves the choice for a year and re-renders the page in place. */
export function LangSwitch({ className }: { className?: string }) {
  const { lang, t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();

  const choose = (next: AdminLang) => {
    if (next === lang) return;
    document.cookie = `${ADMIN_LANG_COOKIE}=${next}; path=/admin; max-age=31536000; samesite=lax`;
    start(() => router.refresh());
  };

  return (
    <div className={className} role="group" aria-label={t.common.language} data-pending={pending || undefined}>
      {(["en", "fr"] as const).map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => choose(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
