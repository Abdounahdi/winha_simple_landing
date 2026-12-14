"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { fmt, type Dictionary, type Locale } from "@/lib/i18n";
import { GOVERNORATE_BY_ID } from "@/lib/governorates";
import { formatPhone, roundPrice, type PlacedOrder } from "@/lib/order";
import { tada } from "@/lib/sound";
import styles from "./Confirmation.module.scss";

// Symbols that burst out of the check mark, with their flight angle (deg).
const BURST = [
  { s: "chili", a: -160 },
  { s: "jasmine", a: -120 },
  { s: "evil-eye", a: -60 },
  { s: "chechia", a: -20 },
  { s: "watermelon", a: 20 },
  { s: "nokia-3310", a: 60 },
  { s: "brik", a: 120 },
  { s: "boga", a: 160 },
];

type Props = {
  order: PlacedOrder;
  t: Dictionary["order"];
  lang: Locale;
  onAgain: () => void;
};

export function Confirmation({ order, t, lang, onAgain }: Props) {
  const c = t.confirm;
  const heading = useRef<HTMLHeadingElement>(null);
  const money = (n: number) => `${roundPrice(n)} ${t.currency}`;
  const firstName = order.fullName.split(" ")[0];
  const place = [order.city, GOVERNORATE_BY_ID[order.governorate]?.[lang]].filter(Boolean).join(", ");

  // New screen: start at the top and move focus to the heading for screen readers.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
    tada();
  }, []);

  return (
    <section className="shell" aria-labelledby="confirm-title">
      <div className={styles.panel}>
        <div className={styles.burst} aria-hidden="true">
          {BURST.map((b, i) => (
            <span key={b.s} className={styles.flyer} style={{ "--a": `${b.a}deg`, "--i": i } as CSSProperties}>
              <Image src={`/symbols/${b.s}.webp`} alt="" width={56} height={56} />
            </span>
          ))}
          <span className={styles.badge}>
            <svg viewBox="0 0 52 52">
              <path d="M14 27l8 8 16-17" />
            </svg>
          </span>
        </div>

        <p className={styles.eyebrow}>{c.eyebrow}</p>
        <h1 id="confirm-title" ref={heading} tabIndex={-1} className={styles.title}>
          {c.title}
        </h1>
        <p className={styles.thanks}>{fmt(c.thanks, { name: firstName })}</p>
        <p className={styles.call}>
          {/* keep the number left-to-right even inside an Arabic sentence */}
          {c.callNote.split("{phone}").map((part, i) => (
            <span key={i}>
              {i > 0 && (
                <bdi dir="ltr" className={styles.phoneNum}>
                  {formatPhone(order.phone)}
                </bdi>
              )}
              {part}
            </span>
          ))}
        </p>

        {/* The receipt */}
        <div className={styles.ticket}>
          <div className={styles.ticketHead}>
            <span>{c.number}</span>
            <strong dir="ltr">{order.id}</strong>
          </div>

          <dl className={styles.lines}>
            <div>
              <dt>{fmt(c.items, { n: order.quantity })}</dt>
              <dd>{money(order.subtotal)}</dd>
            </div>
            <div>
              <dt>{t.delivery}</dt>
              <dd>{order.deliveryFee === 0 ? t.freeDelivery : money(order.deliveryFee)}</dd>
            </div>
            <div className={styles.total}>
              <dt>{t.total}</dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>

          <dl className={styles.meta}>
            <div>
              <dt>{c.deliverTo}</dt>
              <dd>
                <strong>{order.fullName}</strong>
                <br />
                {order.address}
                <br />
                {place}
              </dd>
            </div>
            <div>
              <dt>{c.payment}</dt>
              <dd>{t.cod}</dd>
            </div>
          </dl>
        </div>

        <div className={styles.next}>
          <h2>{c.nextTitle}</h2>
          <ol>
            {c.next.map((step, i) => (
              <li key={step} style={{ "--i": i } as CSSProperties}>
                <span aria-hidden="true">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.actions}>
          <a href={`/${lang}`} className="btn btn--primary">
            {c.home}
          </a>
          <button type="button" className="btn btn--ghost" onClick={onAgain}>
            {c.again}
          </button>
        </div>
      </div>
    </section>
  );
}
