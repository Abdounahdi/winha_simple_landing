"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { fmt, type Dictionary } from "@/lib/i18n";
import { images } from "@/lib/images";
import styles from "./Gallery.module.scss";

// The wide shot of three cards would lose the side cards if cropped.
const CONTAIN = new Set([5]);

type Props = { t: Dictionary["order"]["gallery"] };

// Swipe on phones (CSS scroll-snap), click the thumbnails anywhere.
export function Gallery({ t }: Props) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(i);
  };

  const show = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setActive(i);
  };

  return (
    <div className={styles.gallery} role="group" aria-roledescription="carousel" aria-label={t.label}>
      <div ref={track} className={styles.track} onScroll={onScroll} dir="ltr">
        {images.gallery.map((img, i) => (
          <div key={i} className={styles.slide} aria-hidden={i !== active || undefined}>
            <Image
              src={img}
              alt={t.alts[i]}
              placeholder="blur"
              fill
              priority={i === 0}
              sizes="(max-width: 900px) 92vw, 560px"
              className={CONTAIN.has(i) ? styles.contain : undefined}
            />
          </div>
        ))}
      </div>

      <div className={styles.thumbs}>
        {images.gallery.map((img, i) => (
          <button
            key={i}
            type="button"
            className={styles.thumb}
            aria-current={i === active || undefined}
            aria-label={fmt(t.show, { n: i + 1 })}
            onClick={() => show(i)}
          >
            <Image src={img} alt="" placeholder="blur" fill sizes="64px" />
          </button>
        ))}
      </div>
    </div>
  );
}
