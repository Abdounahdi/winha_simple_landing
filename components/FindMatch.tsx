"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { CARDS, sharedSymbol } from "@/lib/deck";
import { fmt, type Dictionary, type Locale } from "@/lib/i18n";
import { nope, slap, tada } from "@/lib/sound";
import { SYMBOL_BY_SLUG } from "@/lib/symbols";
import { CardFace } from "./CardFace";
import { Icon } from "./Icon";
import styles from "./FindMatch.module.scss";

type Round = { a: number; b: number; shared: string };

function newRound(prev: Round | null): Round {
  let a = 0;
  let b = 0;
  do {
    a = Math.floor(Math.random() * CARDS.length);
    b = Math.floor(Math.random() * CARDS.length);
  } while (a === b || (prev && (a === prev.a || b === prev.b)));
  return { a, b, shared: sharedSymbol(CARDS[a], CARDS[b]) };
}

type Props = { t: Dictionary["play"]; lang: Locale };

export function FindMatch({ t, lang }: Props) {
  const [round, setRound] = useState<Round | null>(null);
  const [found, setFound] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const startedAt = useRef(0);

  const numberLocale = lang === "ar" ? "ar-TN" : lang;
  const name = (slug: string) => SYMBOL_BY_SLUG[slug]?.[lang] ?? slug;
  const seconds = (n: number | null) => (n === null ? "–" : fmt(t.seconds, { n: n.toLocaleString(numberLocale) }));

  function deal() {
    setRound((prev) => newRound(prev));
    setFound(false);
    setWrong(null);
    setMessage("");
    startedAt.current = performance.now();
    slap();
  }

  function pick(slug: string) {
    if (!round || found) return;
    if (slug === round.shared) {
      const secs = Math.round((performance.now() - startedAt.current) / 100) / 10;
      setFound(true);
      setScore((s) => s + 1);
      setLast(secs);
      setBest((b) => (b === null ? secs : Math.min(b, secs)));
      setMessage(fmt(t.found, { name: name(slug) }));
      tada();
    } else {
      setWrong(slug);
      setMessage(t.wrong);
      nope();
      window.setTimeout(() => setWrong((w) => (w === slug ? null : w)), 450);
    }
  }

  return (
    <section className="shell" id="find-the-match" aria-labelledby="play-title">
      <div className={styles.panel}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h2 id="play-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.body}>{t.body}</p>
        </div>

        <div className={styles.table} data-found={found || undefined}>
          {round ? (
            <>
              <div className={`${styles.slot} ${styles.slotA}`} key={`a-${round.a}`}>
                <p className="visually-hidden">{t.cardA}</p>
                <CardFace card={CARDS[round.a]} onPick={pick} label={name} wrong={wrong} disabled={found} highlight={found ? round.shared : null} />
              </div>
              <div className={`${styles.slot} ${styles.slotB}`} key={`b-${round.b}`}>
                <p className="visually-hidden">{t.cardB}</p>
                <CardFace card={CARDS[round.b]} onPick={pick} label={name} wrong={wrong} disabled={found} highlight={found ? round.shared : null} />
              </div>
            </>
          ) : (
            // Before the first deal the face-down cards are a big tap target too.
            <button type="button" className={styles.deck} onClick={deal} aria-label={t.start}>
              <Image src="/cards/card-back.webp" alt="" width={360} height={360} className={`${styles.back} ${styles.slotA}`} />
              <Image src="/cards/card-back.webp" alt="" width={360} height={360} className={`${styles.back} ${styles.slotB}`} />
            </button>
          )}
        </div>

        <div className={styles.controls}>
          <dl className={styles.score}>
            <div>
              <dt>{t.score}</dt>
              <dd>{score.toLocaleString(numberLocale)}</dd>
            </div>
            <div>
              <dt>{t.time}</dt>
              <dd>{seconds(last)}</dd>
            </div>
            <div>
              <dt>{t.best}</dt>
              <dd>{seconds(best)}</dd>
            </div>
          </dl>

          <div className={styles.actions}>
            <button type="button" className={`btn ${round && !found ? styles.next : "btn--primary"}`} onClick={deal}>
              <Icon name="play" />
              {round ? t.next : t.start}
            </button>
            <p className={styles.message} role="status" data-good={found || undefined}>
              {message}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
