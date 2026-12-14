"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { navHrefs, site } from "@/lib/site";
import { Icon } from "./Icon";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LanguageDropdown } from "./LanguageDropdown";
import { images } from "@/lib/images";
import styles from "./Header.module.scss";

// `subpath` is set on pages other than home (e.g. "/symboles"), so the
// section links point back to the home page instead of a missing anchor.
type Props = { t: Dictionary["nav"]; lang: Locale; subpath?: string };

export function Header({ t, lang, subpath = "" }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  // Full section width at the top of the page, compact pill once scrolling.
  // Slides away while scrolling down and comes back as soon as you scroll up.
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      setScrolled(y > 8);
      if (y < 120) setHidden(false);
      else if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
      // small jitters (and iOS bounce) shouldn't toggle it
      if (Math.abs(delta) > 6 || y < 120) lastY = y;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);
  const home = subpath ? `/${lang}` : "";
  const orderHref = `/${lang}${site.orderPath}`;
  // no point showing "Buy now" on the order page itself
  const showBuy = subpath !== site.orderPath;

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ""} ${hidden && !open ? styles.hidden : ""}`}>
      <div className={styles.bar}>
        <a href={subpath ? `/${lang}` : "#top"} className={styles.brand} aria-label={t.home}>
          <Image src={images.logoHeader} alt="" width={44} height={44} className={styles.logo} priority />
          <span className={styles.wordmark}>
            Winha<span lang="ar" dir="rtl">{site.arabicName}</span>
          </span>
        </a>

        <nav className={`${styles.nav} ${open ? styles.navOpen : ""}`} aria-label="Main">
          <ul>
            {navHrefs.map((href, i) => (
              <li key={href}>
                <a href={home + href} onClick={close}>
                  {t.links[i]}
                </a>
              </li>
            ))}
            {showBuy && (
              <li className={styles.menuCta}>
                <a href={orderHref} className="btn btn--primary" onClick={close}>
                  <Icon name="cart" />
                  {t.buy}
                </a>
              </li>
            )}
          </ul>
        </nav>

        <div className={styles.actions}>
          <LanguageSwitcher current={lang} label={t.language} className={styles.barLang} subpath={subpath} />
          <LanguageDropdown current={lang} label={t.language} className={styles.mobileLang} subpath={subpath} />
          {showBuy && (
            <a href={orderHref} className={`btn btn--primary btn--sm ${styles.barCta}`}>
              <Icon name="cart" />
              {t.buy}
            </a>
          )}
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-label={open ? t.closeMenu : t.openMenu}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>
    </header>
  );
}
