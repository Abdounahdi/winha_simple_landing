import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SymbolGrid } from "@/components/SymbolGrid";
import { isLocale, locales } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/server";
import { images } from "@/lib/images";
import { site } from "@/lib/site";
import { SYMBOLS } from "@/lib/symbols";
import styles from "./page.module.scss";

type Params = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = (await getDictionary(lang)).symbols;
  const path = site.symbolsPath;

  return {
    title: { absolute: t.metaTitle },
    description: t.metaDescription,
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { ...Object.fromEntries(locales.map((l) => [l, `/${l}${path}`])), "x-default": `/en${path}` },
    },
    openGraph: { url: `/${lang}${path}`, title: t.metaTitle, description: t.metaDescription },
  };
}

export default async function SymbolsPage({ params }: Params) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = await getDictionary(lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t.symbols.metaTitle,
    inLanguage: lang,
    numberOfItems: SYMBOLS.length,
    itemListElement: SYMBOLS.map((s) => ({
      "@type": "ListItem",
      position: s.n,
      name: s[lang],
      url: `${site.url}/${lang}${site.symbolsPath}#${s.slug}`,
      image: `${site.url}/symbols/${s.slug}.webp`,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header t={t.nav} lang={lang} subpath={site.symbolsPath} />
      <main className="page">
        <section className="shell" id="top" aria-labelledby="symbols-title">
          <div className={styles.head}>
            <div className={styles.copy}>
              <Link href={`/${lang}`} className={styles.back}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 12H5M11 6l-6 6 6 6" />
                </svg>
                {t.symbols.back}
              </Link>
              <p className={styles.eyebrow}>{t.symbols.eyebrow}</p>
              <h1 id="symbols-title" className={styles.title}>
                {t.symbols.title}
              </h1>
              <p className={styles.intro}>{t.symbols.intro}</p>
            </div>
            <div className={styles.mascot} aria-hidden="true">
              <Image src={images.mascotWondering} alt="" placeholder="blur" sizes="(max-width: 900px) 200px, 340px" priority />
            </div>
          </div>
        </section>

        <section className="shell" aria-label={t.symbols.eyebrow}>
          <div className={styles.board}>
            <SymbolGrid t={t.symbols} lang={lang} />
          </div>
        </section>
      </main>
      <Footer t={t.footer} navLinks={t.nav.links} lang={lang} home={`/${lang}`} />
    </>
  );
}
