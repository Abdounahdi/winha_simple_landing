"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { fmt, type Dictionary, type Locale } from "@/lib/i18n";
import { pop } from "@/lib/sound";
import { SYMBOLS } from "@/lib/symbols";
import styles from "./SymbolGrid.module.scss";

type Props = { t: Dictionary["symbols"]; lang: Locale };

export function SymbolGrid({ t, lang }: Props) {
  // Only one card shows its names at a time: flipping a new one turns the last one back.
  const [flipped, setFlipped] = useState<string | null>(null);

  // Coming from the home page with /symboles#chili: flip that card and bring it into view.
  useEffect(() => {
    const open = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      if (!SYMBOLS.some((s) => s.slug === slug)) return;
      setFlipped(slug);
      document.getElementById(slug)?.scrollIntoView({ block: "center" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  const toggle = (slug: string) => {
    pop();
    setFlipped((f) => (f === slug ? null : slug));
  };

  return (
    <ul className={styles.grid}>
      {SYMBOLS.map((s) => {
        const isFlipped = flipped === s.slug;
        return (
          <li key={s.slug} id={s.slug} className={styles.item}>
            <button
              type="button"
              className={styles.flip}
              data-flipped={isFlipped || undefined}
              aria-pressed={isFlipped}
              title={fmt(isFlipped ? t.flipBack : t.flip, { name: s[lang] })}
              onClick={() => toggle(s.slug)}
            >
              <span className="visually-hidden">
                {s[lang]} ({[s.ar, s.fr, s.en].filter((v) => v !== s[lang]).join(" · ")})
              </span>
              <span className={styles.inner} aria-hidden="true">
                <span className={styles.front}>
                  <Image src={`/symbols/${s.slug}.webp`} alt="" width={160} height={160} sizes="(max-width: 600px) 30vw, 140px" />
                </span>
                <span className={styles.back}>
                  <span lang="ar" dir="rtl" className={styles.ar}>
                    {s.ar}
                  </span>
                  <span lang="fr" className={styles.fr}>
                    {s.fr}
                  </span>
                  <span lang="en" className={styles.en}>
                    {s.en}
                  </span>
                </span>
              </span>
            </button>
            <p className={styles.label} aria-hidden="true">
              <span className={styles.num}>{s.n}</span>
              {s[lang]}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
