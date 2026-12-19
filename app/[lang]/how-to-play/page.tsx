import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Crown, Gift, Pawn } from "@/components/how/icons";
import { fmt, isLocale, locales } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/server";
import { MODES } from "@/lib/modes";
import { site } from "@/lib/site";
import styles from "./page.module.scss";

type Params = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = (await getDictionary(lang)).howToPlay;
  const path = site.howToPlayPath;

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

export default async function HowToPlayPage({ params }: Params) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const how = t.howToPlay;
  const modes = how.modes.map((m, i) => ({ ...m, ...MODES[i], n: i + 1, id: `mode-${i + 1}` }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: how.metaTitle,
    description: how.metaDescription,
    inLanguage: lang,
    step: modes.map((m) => ({
      "@type": "HowToSection",
      name: fmt(how.mode, { n: m.n }),
      url: `${site.url}/${lang}${site.howToPlayPath}#${m.id}`,
      itemListElement: [...m.setup, ...m.steps, m.win].map((text) => ({ "@type": "HowToStep", text })),
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header t={t.nav} lang={lang} subpath={site.howToPlayPath} />
      <main className="page">
        <section className="shell" id="top" aria-labelledby="how-title">
          <div className={styles.head}>
            <Link href={`/${lang}`} className={styles.back}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 12H5M11 6l-6 6 6 6" />
              </svg>
              {how.back}
            </Link>
            <p className={styles.eyebrow}>{how.eyebrow}</p>
            <h1 id="how-title" className={styles.title}>
              {how.title}
            </h1>
            <p className={styles.intro}>{how.intro}</p>

            <nav aria-label={how.modesNav}>
              <ol className={styles.jump}>
                {modes.map((m) => (
                  <li key={m.id}>
                    <a href={`#${m.id}`} className={styles.pill}>
                      <Pawn color={m.pawn} className={styles.pillPawn} />
                      {fmt(how.mode, { n: m.n })}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </section>

        <section className="shell" aria-label={how.modesNav}>
          <div className={styles.board}>
            {modes.map((m) => (
              <article key={m.id} id={m.id} className={styles.mode} aria-labelledby={`${m.id}-title`}>
                <h2 id={`${m.id}-title`} className={styles.badge} style={{ "--pawn": m.pawn } as CSSProperties}>
                  <Pawn color={m.pawn} className={styles.badgePawn} />
                  {fmt(how.mode, { n: m.n })}
                </h2>

                {/* Video and rules swap sides from one mode to the next. */}
                <div className={styles.modeGrid} data-flip={m.n % 2 === 0 || undefined}>
                  <div className={styles.video}>
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${m.video}?rel=0&playsinline=1`}
                      title={fmt(how.video, { n: m.n })}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>

                  <div className={styles.rules}>
                    <div className={styles.setupBlock}>
                      <h3 className={styles.blockTitle}>{how.setup}</h3>
                      <ul className={styles.setup}>
                        {m.setup.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className={styles.blockTitle}>{how.play}</h3>
                      <ol className={styles.steps}>
                        {m.steps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                    </div>

                    {"callout" in m && m.callout && (
                      <p className={styles.callout}>
                        <Gift className={styles.calloutIcon} />
                        {m.callout}
                      </p>
                    )}

                    <div className={styles.win}>
                      <Crown className={styles.winCrown} />
                      <div>
                        <h3 className={styles.blockTitle}>{how.win}</h3>
                        <p>{m.win}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <Footer t={t.footer} navLinks={t.nav.links} lang={lang} home={`/${lang}`} />
    </>
  );
}
