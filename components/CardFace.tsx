import Image from "next/image";
import type { Card } from "@/lib/deck";
import styles from "./CardFace.module.scss";

type Props = {
  card: Card;
  onPick: (slug: string) => void;
  label: (slug: string) => string;
  /** Symbol to circle once it's been found. */
  highlight?: string | null;
  wrong?: string | null;
  disabled?: boolean;
};

// A real Winha card, laid out symbol by symbol so each one can be tapped.
export function CardFace({ card, onPick, label, highlight, wrong, disabled }: Props) {
  const ring = highlight ? card.symbols.find((p) => p.s === highlight) : undefined;

  return (
    <div className={styles.card}>
      {card.symbols.map((p) => (
        <button
          key={p.s}
          type="button"
          className={styles.symbol}
          data-wrong={wrong === p.s || undefined}
          disabled={disabled}
          onClick={() => onPick(p.s)}
          aria-label={label(p.s)}
          style={{
            left: `${p.x * 100}%`,
            top: `${p.y * 100}%`,
            width: `${p.size * 100}%`,
            height: `${p.size * 100}%`,
            ["--rot" as string]: `${p.rot}deg`,
          }}
        >
          <Image src={`/symbols/${p.s}.webp`} alt="" fill sizes="(max-width: 600px) 80px, 140px" draggable={false} />
        </button>
      ))}
      {ring && (
        <span
          className={styles.ring}
          aria-hidden="true"
          style={{ left: `${ring.x * 100}%`, top: `${ring.y * 100}%`, width: `${ring.size * 125}%` }}
        />
      )}
    </div>
  );
}
