"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "./I18n";

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * A number that runs up to its value (fast at first, settling at the end).
 * When the value changes later it runs from the old value to the new one.
 * Screen readers get the final value straight away.
 */
export function CountUp({
  value,
  format,
  duration = 1100,
  delay = 0,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  delay?: number;
}) {
  const { f } = useT();
  const fmt = format ?? f.num;
  const [shown, setShown] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      current.current = value;
      setShown(value);
      return;
    }
    const from = current.current;
    let raf = 0;
    let start = 0;
    const tick = (t: number) => {
      if (!start) start = t + delay;
      const p = Math.min(1, Math.max(0, (t - start) / duration));
      const v = from + (value - from) * easeOut(p);
      current.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, delay]);

  return (
    <>
      <span aria-hidden="true" style={{ fontVariantNumeric: "tabular-nums" }}>
        {fmt(shown)}
      </span>
      <span className="visually-hidden">{fmt(value)}</span>
    </>
  );
}

/** Width of an element, kept up to date (for charts drawn in real pixels). */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
