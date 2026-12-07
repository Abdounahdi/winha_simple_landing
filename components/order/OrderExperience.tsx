"use client";

import { useState } from "react";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { PlacedOrder } from "@/lib/order";
import { site } from "@/lib/site";
import { Confirmation } from "./Confirmation";
import { Gallery } from "./Gallery";
import { OrderForm } from "./OrderForm";
import styles from "./OrderExperience.module.scss";

type Props = { t: Dictionary["order"]; lang: Locale };

// The order page: product + form, swapped for the confirmation once placed.
export function OrderExperience({ t, lang }: Props) {
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  // Bumped on "place another order" so the form starts fresh.
  const [round, setRound] = useState(0);

  if (placed) {
    return (
      <Confirmation
        order={placed}
        t={t}
        lang={lang}
        onAgain={() => {
          setPlaced(null);
          setRound((r) => r + 1);
          window.scrollTo({ top: 0, behavior: "instant" });
        }}
      />
    );
  }

  return (
    <>
      <section className="shell" id="top">
        <div className={styles.layout}>
          <aside className={styles.product} aria-label={t.productName}>
            <Gallery t={t.gallery} />

            <div className={styles.info}>
              <div className={styles.nameRow}>
                <div>
                  <h1 className={styles.name}>{t.productName}</h1>
                  <p className={styles.tagline}>{t.productTagline}</p>
                </div>
                <p className={styles.price}>
                  <strong>{site.unitPrice}</strong>
                  <span>{t.currency}</span>
                </p>
              </div>

              <ul className={styles.perks}>
                {t.perks.map((perk) => (
                  <li key={perk}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                    {perk}
                  </li>
                ))}
              </ul>

              <div className={styles.includes}>
                <h3>{t.includesTitle}</h3>
                <ul>
                  {t.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>

          <div className={styles.formPanel}>
            <OrderForm key={round} t={t} lang={lang} onPlaced={setPlaced} />
          </div>
        </div>
      </section>
    </>
  );
}
