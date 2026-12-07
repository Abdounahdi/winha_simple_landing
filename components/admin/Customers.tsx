"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState, type CSSProperties } from "react";
import { getCustomers, type Customer } from "@/lib/admin/data";
import { initials, phone } from "@/lib/admin/format";
import { fill } from "@/lib/admin/i18n";
import { images } from "@/lib/images";
import { useT } from "./I18n";
import { AIcon } from "./icons";
import { LoadError } from "./LoadError";
import { CountUp } from "./motion";
import ui from "./ui.module.scss";
import styles from "./Customers.module.scss";

type Sort = "recent" | "spent" | "orders";
const PAGE = 15;

export function Customers() {
  const [list, setList] = useState<Customer[] | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [limit, setLimit] = useState(PAGE);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const q = useDeferredValue(query);
  const { t, f } = useT();

  useEffect(() => {
    setFailed(false);
    getCustomers()
      .then(setList)
      .catch(() => setFailed(true));
  }, [attempt]);
  useEffect(() => setLimit(PAGE), [q, sort]);

  const stats = useMemo(() => {
    if (!list?.length) return null;
    const returning = list.filter((c) => c.orders > 1).length;
    const spent = list.reduce((s, c) => s + c.spent, 0);
    const orders = list.reduce((s, c) => s + c.orders, 0);
    return { total: list.length, returning: (returning / list.length) * 100, avg: spent / orders };
  }, [list]);

  const shown = useMemo(() => {
    if (!list) return [];
    const term = q.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    const filtered = term
      ? list.filter((c) => c.fullName.toLowerCase().includes(term) || c.email.includes(term) || f.gov(c.governorate).toLowerCase().includes(term) || (digits.length >= 3 && c.phone.includes(digits)))
      : list;
    const sorted = [...filtered];
    if (sort === "spent") sorted.sort((a, b) => b.spent - a.spent);
    if (sort === "orders") sorted.sort((a, b) => b.orders - a.orders || b.spent - a.spent);
    return sorted;
  }, [list, q, sort, f]);

  return (
    <>
      <div className={ui.head}>
        <div>
          <h1 className={ui.title}>{t.customers.title}</h1>
          <p className={ui.subtitle}>{t.customers.sub}</p>
        </div>
      </div>

      <section className={styles.stats} aria-label={t.customers.summary}>
        {[
          { label: t.customers.count, icon: "customers" as const, value: stats?.total, format: undefined },
          { label: t.customers.returning, icon: "sparkle" as const, value: stats?.returning, format: (n: number) => `${Math.round(n)}%` },
          { label: t.customers.avg, icon: "bag" as const, value: stats?.avg, format: f.money },
        ].map((s, i) => (
          <article key={s.label} className={`${ui.card} ${styles.stat} ${stats ? ui.rise : ""}`} style={{ "--i": i } as CSSProperties}>
            <span className={styles.statIcon}>
              <AIcon name={s.icon} />
            </span>
            <div>
              <p className={styles.statLabel}>{s.label}</p>
              <p className={styles.statValue}>{s.value === undefined ? <span className="skeleton" style={{ display: "block", width: 80, height: 26, marginTop: 4 }} /> : <CountUp value={s.value} format={s.format} delay={i * 90} />}</p>
            </div>
          </article>
        ))}
      </section>

      <div className={styles.toolbar}>
        <label className={`${ui.affix} ${styles.search}`}>
          <AIcon name="search" />
          <input className={ui.input} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.customers.search} aria-label={t.customers.searchLabel} />
        </label>
        <div className={ui.segmented} role="group" aria-label={t.customers.sortBy}>
          {(
            [
              ["recent", t.customers.recent],
              ["spent", t.customers.spent],
              ["orders", t.customers.most],
            ] as [Sort, string][]
          ).map(([v, label]) => (
            <button key={v} type="button" aria-pressed={sort === v} onClick={() => setSort(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className={`${ui.card} ${styles.list}`} aria-busy={!list}>
        {failed ? (
          <LoadError onRetry={() => setAttempt((a) => a + 1)} />
        ) : !list ? (
          Array.from({ length: 7 }, (_, i) => (
            <div key={i} className={styles.skRow}>
              <div className="skeleton" style={{ width: 42, height: 42, borderRadius: "50%" }} />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ width: "40%", height: 14 }} />
                <div className="skeleton" style={{ width: "25%", height: 12, marginTop: 8 }} />
              </div>
              <div className="skeleton" style={{ width: 70, height: 14 }} />
            </div>
          ))
        ) : shown.length === 0 ? (
          <div className={ui.empty}>
            <Image src={images.mascotWondering} alt="" width={110} height={110} />
            <strong>{t.customers.empty}</strong>
            <span>{t.customers.emptyText}</span>
          </div>
        ) : (
          <>
            <ul className={styles.rows} key={`${sort}-${q}`}>
              {shown.slice(0, limit).map((c, i) => (
                <li key={c.id} className={styles.row} style={{ "--i": i % PAGE } as CSSProperties}>
                  <span className={styles.avatar} data-loyal={c.orders > 1 || undefined}>
                    {initials(c.fullName)}
                  </span>
                  <div className={styles.who}>
                    <strong>
                      {c.fullName}
                      {c.orders > 2 && <span className={styles.loyal}>{t.customers.loyal}</span>}
                    </strong>
                    <span>
                      <span dir="ltr">{phone(c.phone)}</span> · {f.gov(c.governorate)}
                    </span>
                  </div>
                  <div className={styles.cell}>
                    <b>{c.orders}</b>
                    <small>{c.orders === 1 ? t.customers.order : t.customers.orders}</small>
                  </div>
                  <div className={styles.cell}>
                    <b>{f.money(c.spent)}</b>
                    <small>{t.customers.spentLabel}</small>
                  </div>
                  <div className={`${styles.cell} ${styles.last}`}>
                    <b>{f.ago(c.lastOrder)}</b>
                    <small>{t.customers.lastOrder}</small>
                  </div>
                  <Link href={`/admin/orders?q=${c.phone}`} className={styles.go} aria-label={fill(t.customers.ordersFrom, { name: c.fullName })}>
                    <AIcon name="chevronRight" />
                  </Link>
                </li>
              ))}
            </ul>
            {limit < shown.length && (
              <div className={styles.more}>
                <button type="button" className="a-btn a-btn--ghost" onClick={() => setLimit((l) => l + PAGE)}>
                  {fill(t.customers.more, { n: shown.length - limit })}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
