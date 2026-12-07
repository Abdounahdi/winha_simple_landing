"use client";

import { useId, useState, type CSSProperties } from "react";
import { fill } from "@/lib/admin/i18n";
import { useT } from "./I18n";
import { CountUp, useWidth } from "./motion";
import styles from "./charts.module.scss";

// Smooth line through points without overshooting (horizontal tangents).
function smoothPath(pts: [number, number][]) {
  if (!pts.length) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

// A round top value for the y axis (e.g. 1 340 → 1 500).
function niceMax(v: number) {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  for (const s of steps) if (s * pow >= v) return s * pow;
  return 10 * pow;
}

// ─── Area chart ─────────────────────────────────────────────────────

export type Point = { label: string; value: number; sub?: string };

/**
 * Line + soft area. On mount the line draws itself from the start to the end
 * and the area follows behind it. Hover or touch shows the exact value.
 */
export function AreaChart({
  data,
  height = 260,
  format,
  label,
}: {
  data: Point[];
  height?: number;
  format: (n: number) => string;
  label: string;
}) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const { t, f } = useT();
  const gid = useId().replace(/:/g, "");

  const padL = 44;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const w = Math.max(0, width - padL - padR);
  const h = height - padT - padB;
  const max = niceMax(Math.max(...data.map((d) => d.value)) * 1.08);
  const x = (i: number) => padL + (data.length < 2 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v: number) => padT + h - (v / max) * h;
  const pts = data.map((d, i) => [x(i), y(d.value)] as [number, number]);
  const line = smoothPath(pts);
  const area = pts.length ? `${line} L${x(data.length - 1)},${padT + h} L${x(0)},${padT + h} Z` : "";
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(w / 70))));

  const pick = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect();
    const rel = clientX - r.left - padL;
    const i = Math.round((rel / w) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, i)));
  };

  const total = data.reduce((s, d) => s + d.value, 0);
  const best = data.reduce((b, d) => (d.value > b.value ? d : b), data[0] ?? { label: "", value: 0 });

  return (
    <div ref={box} className={styles.area} style={{ height }}>
      <p className="visually-hidden">
        {fill(t.chart.summary, { label, total: format(total), day: best.label, best: format(best.value) })}
      </p>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          aria-hidden="true"
          onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
          onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={`g${gid}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#1f3fc4" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1f3fc4" stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((v, i) => (
            <g key={i} className={styles.grid} style={{ "--i": i } as CSSProperties}>
              <line x1={padL} x2={padL + w} y1={y(v)} y2={y(v)} />
              <text x={padL - 10} y={y(v)} dy="0.32em" textAnchor="end">
                {v >= 1000 ? `${(Math.round(v / 100) / 10).toLocaleString(f.locale)}k` : f.num(v)}
              </text>
            </g>
          ))}

          {data.map((d, i) =>
            (i % every === 0 && data.length - 1 - i >= every * 0.7) || i === data.length - 1 ? (
              <text key={i} className={styles.xLabel} x={x(i)} y={height - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}>
                {d.label}
              </text>
            ) : null,
          )}

          <path className={styles.fill} d={area} fill={`url(#g${gid})`} />
          <path className={styles.line} d={line} pathLength={1} />

          {hover !== null && pts[hover] && (
            <g className={styles.cursor}>
              <line x1={pts[hover][0]} x2={pts[hover][0]} y1={padT} y2={padT + h} />
              <circle cx={pts[hover][0]} cy={pts[hover][1]} r={6} />
            </g>
          )}
        </svg>
      )}

      {hover !== null && pts[hover] && (
        <div
          className={styles.tip}
          style={{
            left: Math.min(Math.max(pts[hover][0], 70), width - 70),
            top: pts[hover][1],
          }}
        >
          <strong>{format(data[hover].value)}</strong>
          <span>
            {data[hover].label}
            {data[hover].sub ? ` · ${data[hover].sub}` : ""}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Sparkline ──────────────────────────────────────────────────────

export function Sparkline({ values, tone = "blue", delay = 0 }: { values: number[]; tone?: "blue" | "green" | "red"; delay?: number }) {
  // drawn in real pixels: a stretched viewBox breaks the draw-in animation in Chrome
  const [box, W] = useWidth<HTMLDivElement>();
  const H = 36;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => [2 + (i / Math.max(1, values.length - 1)) * (W - 4), H - 3 - ((v - min) / (max - min || 1)) * (H - 6)] as [number, number]);
  return (
    <div ref={box} className={styles.spark} data-tone={tone} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {W > 0 && (
        <svg width={W} height={H} aria-hidden="true">
          <path d={smoothPath(pts)} pathLength={1} />
        </svg>
      )}
    </div>
  );
}

// ─── Donut ──────────────────────────────────────────────────────────

export type Slice = { key: string; label: string; value: number; color: string };

/** Each slice sweeps in one after the other, the total counts up in the middle. */
export function Donut({ slices, centerLabel }: { slices: Slice[]; centerLabel: string }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const [active, setActive] = useState<string | null>(null);
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 1.2 : 0;
  let offset = 0;
  const shown = slices.find((s) => s.key === active);

  return (
    <div className={styles.donutWrap}>
      <div className={styles.donut}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className={styles.track} cx="60" cy="60" r="48" pathLength={100} />
          {slices.map((s, i) => {
            const pct = total ? (s.value / total) * 100 : 0;
            const len = Math.max(0, pct - gap);
            const el = (
              <circle
                key={s.key}
                className={styles.slice}
                data-dim={active && active !== s.key ? true : undefined}
                cx="60"
                cy="60"
                r="48"
                pathLength={100}
                stroke={s.color}
                strokeDasharray={`${len} ${100 - len}`}
                strokeDashoffset={-offset}
                style={{ "--i": i } as CSSProperties}
              />
            );
            offset += pct;
            return pct > 0 ? el : null;
          })}
        </svg>
        <div className={styles.center}>
          <strong>
            <CountUp key={shown?.key ?? "all"} value={shown ? shown.value : total} duration={shown ? 400 : 1100} />
          </strong>
          <span>{shown ? shown.label : centerLabel}</span>
        </div>
      </div>

      <ul className={styles.legend}>
        {slices.map((s) => (
          <li key={s.key} onPointerEnter={() => setActive(s.key)} onPointerLeave={() => setActive(null)}>
            <i style={{ background: s.color }} />
            <span>{s.label}</span>
            <b>{total ? Math.round((s.value / total) * 100) : 0}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Horizontal bars ────────────────────────────────────────────────

export function Bars({ rows, format }: { rows: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className={styles.bars}>
      {rows.map((r, i) => (
        <li key={r.label} style={{ "--i": i } as CSSProperties}>
          <div className={styles.barHead}>
            <span>{r.label}</span>
            <b>
              <CountUp value={r.value} delay={i * 70} format={format} />
            </b>
          </div>
          <div className={styles.barTrack}>
            <div className={styles.barFill} style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
