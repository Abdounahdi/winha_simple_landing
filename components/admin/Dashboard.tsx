"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { STATUSES, getDashboard, type Dashboard as Data, type Range } from "@/lib/admin/data";
import { STATUS_TONE } from "@/lib/admin/format";
import { fill } from "@/lib/admin/i18n";
import { images } from "@/lib/images";
import { AreaChart, Bars, Donut, Sparkline } from "./charts";
import { useT } from "./I18n";
import { AIcon, type AdminIconName } from "./icons";
import { LoadError } from "./LoadError";
import { CountUp } from "./motion";
import ui from "./ui.module.scss";
import styles from "./Dashboard.module.scss";

const RANGES: Range[] = [7, 30, 90];

const STATUS_COLORS = { new: "#ffc61a", confirmed: "#1f3fc4", shipped: "#66c7f4", delivered: "#1a9c5b", cancelled: "#d9252f" };

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "late" : h < 12 ? "morning" : h < 18 ? "afternoon" : "evening";
}

export function Dashboard({ name }: { name: string }) {
  const [range, setRange] = useState<Range>(30);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const { t, f } = useT();
  const [hello, setHello] = useState<"hello" | ReturnType<typeof greeting>>("hello");
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => setHello(greeting()), []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setFailed(false);
    getDashboard(range)
      .then((d) => {
        if (!live) return;
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (!live) return;
        setFailed(true);
        setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [range, attempt]);

  const today = new Date().toLocaleDateString(f.locale, { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <div className={ui.head}>
        <div className={styles.hello}>
          <Image src={images.mascotTight} alt="" width={64} height={64} className={styles.helloMascot} priority />
          <div>
            <h1 className={ui.title}>
              {t.dash[hello]}
              {name ? `, ${name}` : ""}
            </h1>
            <p className={ui.subtitle} suppressHydrationWarning>
              {fill(t.dash.sub, { date: today })}
            </p>
          </div>
        </div>
        <div className={ui.segmented} role="group" aria-label={t.dash.period}>
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
              {fill(t.dash.days, { n: r })}
            </button>
          ))}
        </div>
      </div>

      {failed && !data ? (
        <LoadError onRetry={() => setAttempt((a) => a + 1)} />
      ) : !data ? (
        <DashboardSkeleton />
      ) : (
        <div className={styles.grid} data-refreshing={loading || undefined} aria-busy={loading}>
          {data.needsAction > 0 && (
            <Link href="/admin/orders?status=new" className={`${styles.action} ${ui.rise}`}>
              <span className={styles.actionIcon}>
                <AIcon name="phone" />
              </span>
              <span className={styles.actionText}>
                <strong>
                  <CountUp value={data.needsAction} duration={700} /> {data.needsAction === 1 ? t.dash.waitingOne : t.dash.waitingMany}
                </strong>
                <span>{t.dash.waitingText}</span>
              </span>
              <span className={styles.actionGo}>
                {t.dash.open} <AIcon name="arrowRight" />
              </span>
            </Link>
          )}

          <section className={styles.kpis} aria-label={t.dash.keyNumbers}>
            <Kpi i={0} icon="money" label={t.dash.revenue} value={data.kpis.revenue.value} delta={data.kpis.revenue.delta} spark={data.kpis.revenue.spark} format={f.money} />
            <Kpi i={1} icon="orders" label={t.dash.orders} value={data.kpis.orders.value} delta={data.kpis.orders.delta} spark={data.kpis.orders.spark} />
            <Kpi i={2} icon="box" label={t.dash.gamesSold} value={data.kpis.gamesSold.value} delta={data.kpis.gamesSold.delta} spark={data.kpis.gamesSold.spark} />
            <Kpi
              i={3}
              icon="truck"
              label={t.dash.delivered}
              hint={t.dash.deliveredHint}
              value={data.kpis.deliveryRate.value}
              delta={data.kpis.deliveryRate.delta}
              deltaUnit={t.dash.pts}
              spark={data.kpis.deliveryRate.spark}
              format={(n) => `${Math.round(n)}%`}
            />
          </section>

          <section className={`${ui.card} ${ui.rise} ${styles.chart}`} style={{ "--i": 4 } as CSSProperties}>
            <div className={ui.cardHead}>
              <div>
                <h2>{metric === "revenue" ? t.dash.revenue : t.dash.orders}</h2>
                <p>{fill(t.dash.perDay, { n: range })}</p>
              </div>
              <div className={ui.segmented} role="group" aria-label={t.dash.metric}>
                <button type="button" aria-pressed={metric === "revenue"} onClick={() => setMetric("revenue")}>
                  {t.dash.revenue}
                </button>
                <button type="button" aria-pressed={metric === "orders"} onClick={() => setMetric("orders")}>
                  {t.dash.orders}
                </button>
              </div>
            </div>
            <AreaChart
              key={`${range}-${metric}-${data.series.length}-${f.locale}`}
              label={metric === "revenue" ? t.dash.revenuePerDay : t.dash.ordersPerDay}
              format={metric === "revenue" ? f.money : (n) => fill(t.dash.nOrders, { n: f.num(n) })}
              data={data.series.map((d) => ({
                label: new Date(d.date).toLocaleDateString(f.locale, range === 7 ? { weekday: "short" } : { day: "numeric", month: "short" }),
                value: metric === "revenue" ? d.revenue : d.orders,
                sub: metric === "revenue" ? fill(t.dash.nOrders, { n: d.orders }) : undefined,
              }))}
            />
          </section>

          <section className={`${ui.card} ${ui.rise} ${styles.status}`} style={{ "--i": 5 } as CSSProperties}>
            <div className={ui.cardHead}>
              <div>
                <h2>{t.dash.statusTitle}</h2>
                <p>{t.dash.statusSub}</p>
              </div>
            </div>
            <Donut
              key={range}
              centerLabel={t.dash.ordersWord}
              slices={STATUSES.map((s) => ({
                key: s,
                label: t.status[s],
                value: data.statusCounts[s],
                color: STATUS_COLORS[s],
              }))}
            />
          </section>

          <section className={`${ui.card} ${ui.rise} ${styles.places}`} style={{ "--i": 6 } as CSSProperties}>
            <div className={ui.cardHead}>
              <div>
                <h2>{t.dash.placesTitle}</h2>
                <p>{t.dash.placesSub}</p>
              </div>
            </div>
            {data.topGovernorates.length ? (
              <Bars key={range} rows={data.topGovernorates.map((g) => ({ label: f.gov(g.id), value: g.orders }))} />
            ) : (
              <p className={ui.subtitle}>{t.dash.noOrders}</p>
            )}
          </section>

          <section className={`${ui.card} ${ui.rise} ${styles.recent}`} style={{ "--i": 7 } as CSSProperties}>
            <div className={ui.cardHead}>
              <div>
                <h2>{t.dash.latest}</h2>
              </div>
              <Link href="/admin/orders" className={ui.link}>
                {t.common.seeAll} <AIcon name="arrowRight" />
              </Link>
            </div>
            <ul className={styles.recentList}>
              {data.recent.map((o, i) => (
                <li key={o.id} style={{ "--i": i } as CSSProperties}>
                  <Link href={`/admin/orders?open=${o.id}`} className={styles.recentRow}>
                    <span className={styles.recentWho}>
                      <strong>{o.fullName}</strong>
                      <span>
                        {f.gov(o.governorate)} · {f.ago(o.createdAt)}
                      </span>
                    </span>
                    <span className={styles.recentEnd}>
                      <b>{f.money(o.total)}</b>
                      <span className={ui.badge} data-tone={STATUS_TONE[o.status]}>
                        {t.status[o.status]}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <StockCard stock={data.stock} />
        </div>
      )}
    </>
  );
}

function Kpi({
  i,
  icon,
  label,
  hint,
  value,
  delta,
  deltaUnit = "%",
  spark,
  format,
}: {
  i: number;
  icon: AdminIconName;
  label: string;
  hint?: string;
  value: number;
  delta: number;
  deltaUnit?: string;
  spark: number[];
  format?: (n: number) => string;
}) {
  const up = delta >= 0;
  const { t } = useT();
  return (
    <article className={`${ui.card} ${ui.rise} ${styles.kpi}`} style={{ "--i": i } as CSSProperties}>
      <div className={styles.kpiTop}>
        <span className={styles.kpiIcon}>
          <AIcon name={icon} />
        </span>
        <span className={styles.delta} data-up={up || undefined} title={t.dash.vsPrev}>
          <AIcon name={up ? "arrowUp" : "arrowDown"} />
          {Math.abs(delta)}
          {deltaUnit === "%" ? "%" : ` ${deltaUnit}`}
        </span>
      </div>
      <p className={styles.kpiLabel}>
        {label}
        {hint && <small> {hint}</small>}
      </p>
      <p className={styles.kpiValue}>
        <CountUp value={value} format={format} delay={i * 80} />
      </p>
      <Sparkline key={spark.join()} values={spark} tone={up ? "blue" : "red"} delay={300 + i * 80} />
    </article>
  );
}

function StockCard({ stock }: { stock: Data["stock"] }) {
  const low = stock.stock <= stock.lowStockAt;
  const { t } = useT();
  const level = Math.min(100, (stock.stock / Math.max(stock.lowStockAt * 2.5, 1)) * 100);
  return (
    <section className={`${ui.card} ${ui.rise} ${styles.stock}`} data-low={low || undefined} style={{ "--i": 8 } as CSSProperties}>
      <div className={ui.cardHead}>
        <div>
          <h2>{t.dash.stock}</h2>
          <p>{t.dash.stockSub}</p>
        </div>
        {low && (
          <span className={ui.badge} data-tone="red">
            {t.dash.low}
          </span>
        )}
      </div>
      <p className={styles.stockValue}>
        <CountUp value={stock.stock} />
        <span> {t.dash.games}</span>
      </p>
      <div className={styles.meter} aria-hidden="true">
        <div style={{ width: `${level}%` }} />
        <i style={{ left: `${(1 / 2.5) * 100}%` }} />
      </div>
      <p className={styles.stockNote}>
        {stock.daysLeft !== null ? (
          <>
            <AIcon name="clock" /> {fill(t.dash.daysLeft, { n: stock.daysLeft })}
          </>
        ) : (
          t.dash.noSales
        )}
      </p>
      {stock.restock > 0 && (
        <p className={styles.restock}>
          <span>{t.dash.restock}</span>
          <strong>
            <CountUp value={stock.restock} delay={300} /> {t.dash.games}
          </strong>
        </p>
      )}
      <Link href="/admin/product" className={ui.link}>
        {t.dash.updateStock} <AIcon name="arrowRight" />
      </Link>
    </section>
  );
}

function DashboardSkeleton() {
  const { t } = useT();
  return (
    <div className={styles.grid} aria-busy="true" aria-label={t.common.loading}>
      <div className={`skeleton ${styles.skAction}`} />
      <div className={styles.kpis}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${ui.card} ${styles.kpi}`}>
            <div className="skeleton" style={{ width: 42, height: 42, borderRadius: 12 }} />
            <div className="skeleton" style={{ width: "50%", height: 14, marginTop: 18 }} />
            <div className="skeleton" style={{ width: "70%", height: 30, marginTop: 10 }} />
            <div className="skeleton" style={{ width: "100%", height: 30, marginTop: 14 }} />
          </div>
        ))}
      </div>
      <div className={`${ui.card} ${styles.chart}`}>
        <div className="skeleton" style={{ width: 140, height: 20 }} />
        <div className="skeleton" style={{ height: 240, marginTop: 24, borderRadius: 14 }} />
      </div>
      <div className={`${ui.card} ${styles.status}`}>
        <div className="skeleton" style={{ width: 120, height: 20 }} />
        <div className="skeleton" style={{ width: 170, height: 170, margin: "28px auto 0", borderRadius: "50%" }} />
      </div>
      {["places", "recent", "stock"].map((c) => (
        <div key={c} className={`${ui.card} ${styles[c] ?? ""}`}>
          <div className="skeleton" style={{ width: 150, height: 20 }} />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 16, marginTop: 20, width: `${90 - i * 12}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}
