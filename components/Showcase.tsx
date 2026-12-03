import Image from "next/image";
import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/i18n";
import { site } from "@/lib/site";
import { SYMBOLS } from "@/lib/symbols";
import styles from "./Showcase.module.scss";

const ROWS = [SYMBOLS.slice(0, 29), SYMBOLS.slice(29)];

type Props = { t: Dictionary["showcase"]; lang: Locale };

export function Showcase({ t, lang }: Props) {
  const page = `/${lang}${site.symbolsPath}`;

  return (
    <section className="shell" id="symbols" aria-labelledby="cast-title">
      <div className={styles.panel}>
        <div className={styles.head}>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h2 id="cast-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.body}>{t.body}</p>
        </div>

        {ROWS.map((row, r) => (
          <div key={r} className={styles.marquee} data-row={r}>
            {/* The row is rendered twice so the loop never shows a gap; the copy is hidden from screen readers. */}
            <ul className={styles.track}>
              {[...row, ...row].map((s, i) => {
                const clone = i >= row.length;
                return (
                  <li key={`${s.slug}-${i}`} aria-hidden={clone || undefined}>
                    <Link href={`${page}#${s.slug}`} className={styles.sticker} tabIndex={clone ? -1 : undefined}>
                      <span className={styles.disc}>
                        <Image src={`/symbols/${s.slug}.webp`} alt="" width={96} height={96} sizes="96px" loading="lazy" />
                      </span>
                      <span className={styles.name}>{s[lang]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className={styles.foot}>
          <Link href={page} className="btn btn--primary">
            {t.cta}
            <svg className={styles.arrow} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
