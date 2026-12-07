"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useDeferredValue, useEffect, useMemo, useState, type CSSProperties } from "react";
import { STATUSES, getOrders, updateOrderStatus, type AdminOrder, type OrderStatus } from "@/lib/admin/data";
import { STATUS_TONE, nextStatus, phone } from "@/lib/admin/format";
import { fill } from "@/lib/admin/i18n";
import { images } from "@/lib/images";
import Image from "next/image";
import { useT } from "./I18n";
import { AIcon } from "./icons";
import { LoadError } from "./LoadError";
import { OrderPanel } from "./OrderPanel";
import { useToast } from "./Toast";
import ui from "./ui.module.scss";
import styles from "./Orders.module.scss";

const PAGE = 12;
type Filter = OrderStatus | "all";

export function Orders() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const toast = useToast();
  const { t, f } = useT();

  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const deferred = useDeferredValue(query);

  const filter = (STATUSES as readonly string[]).includes(params.get("status") ?? "") ? (params.get("status") as OrderStatus) : "all";
  const openId = params.get("open");

  // Filter and open order live in the URL, so a link can point at "new orders" or one order.
  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  useEffect(() => {
    setFailed(false);
    getOrders()
      .then(setOrders)
      .catch(() => setFailed(true));
  }, [attempt]);

  useEffect(() => setPage(0), [filter, deferred]);

  const counts = useMemo(() => {
    const c = { all: orders?.length ?? 0 } as Record<Filter, number>;
    for (const s of STATUSES) c[s] = orders?.filter((o) => o.status === s).length ?? 0;
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    if (!orders) return [];
    const q = deferred.trim().toLowerCase().replace(/\s+/g, " ");
    const qDigits = q.replace(/\D/g, "");
    return orders.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!q) return true;
      return (
        o.fullName.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        f.gov(o.governorate).toLowerCase().includes(q) ||
        (qDigits.length >= 3 && o.phone.includes(qDigits))
      );
    });
  }, [orders, filter, deferred, f]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const open = orders?.find((o) => o.id === openId) ?? null;

  const changeStatus = async (order: AdminOrder, status: OrderStatus) => {
    setBusy(order.id);
    try {
      const updated = await updateOrderStatus(order.id, status);
      setOrders((list) => list?.map((o) => (o.id === updated.id ? updated : o)) ?? list);
      toast(fill(t.orders.marked, { id: order.id, status: t.status[status].toLowerCase() }));
    } catch {
      toast(t.orders.failed, "error");
    } finally {
      setBusy(null);
    }
  };

  const exportCsv = () => {
    const head = t.orders.csv;
    const rows = filtered.map((o) => [o.id, o.createdAt, t.status[o.status], o.fullName, o.phone, o.email, f.gov(o.governorate), o.city, o.address, o.quantity, o.total, o.note]);
    const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `winha-orders-${filter}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(fill(t.orders.exported, { n: filtered.length }));
  };

  const tabs: Filter[] = ["all", ...STATUSES];

  return (
    <>
      <div className={ui.head}>
        <div>
          <h1 className={ui.title}>{t.orders.title}</h1>
          <p className={ui.subtitle}>{t.orders.sub}</p>
        </div>
        <div className={ui.actions}>
          <button type="button" className="a-btn a-btn--ghost" onClick={exportCsv} disabled={!orders || !filtered.length}>
            <AIcon name="download" />
            {t.orders.export}
          </button>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist" aria-label={t.orders.filter}>
          {tabs.map((tab) => (
            <button key={tab} type="button" role="tab" aria-selected={filter === tab} onClick={() => setParam("status", tab === "all" ? null : tab)} className={styles.tab}>
              {tab === "all" ? t.orders.all : t.status[tab]}
              <span className={styles.tabCount} data-hot={tab === "new" && counts.new > 0 ? true : undefined}>
                {orders ? counts[tab] : "–"}
              </span>
            </button>
          ))}
        </div>

        <label className={`${ui.affix} ${styles.search}`}>
          <AIcon name="search" />
          <input
            className={ui.input}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.orders.search}
            aria-label={t.orders.searchLabel}
          />
        </label>
      </div>

      {failed ? (
        <LoadError onRetry={() => setAttempt((a) => a + 1)} />
      ) : (
      <section className={`${ui.card} ${styles.list}`} aria-busy={!orders}>
        {!orders ? (
          <ListSkeleton />
        ) : shown.length === 0 ? (
          <div className={ui.empty}>
            <Image src={images.mascotWondering} alt="" width={110} height={110} />
            <strong>{query ? t.orders.emptyQuery : t.orders.empty}</strong>
            <span>{query ? t.orders.emptyQueryText : t.orders.emptyText}</span>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t.orders.colOrder}</th>
                  <th>{t.orders.colCustomer}</th>
                  <th>{t.orders.colPlace}</th>
                  <th className={styles.num}>{t.orders.colQty}</th>
                  <th className={styles.num}>{t.orders.colTotal}</th>
                  <th>{t.orders.colStatus}</th>
                  <th>
                    <span className="visually-hidden">{t.orders.colNext}</span>
                  </th>
                </tr>
              </thead>
              <tbody key={`${filter}-${page}-${deferred}`}>
                {shown.map((o, i) => {
                  const next = nextStatus(o.status);
                  return (
                    <tr key={o.id} style={{ "--i": i } as CSSProperties} onClick={() => setParam("open", o.id)} data-active={openId === o.id || undefined}>
                      <td>
                        <button type="button" className={styles.rowLink} onClick={() => setParam("open", o.id)}>
                          {o.id}
                        </button>
                        <small>{f.ago(o.createdAt)}</small>
                      </td>
                      <td>
                        <strong>{o.fullName}</strong>
                        <small dir="ltr">{phone(o.phone)}</small>
                      </td>
                      <td>
                        {f.gov(o.governorate)}
                        <small>{o.city}</small>
                      </td>
                      <td className={styles.num}>{o.quantity}</td>
                      <td className={styles.num}>
                        <strong>{f.money(o.total)}</strong>
                      </td>
                      <td>
                        <span className={ui.badge} data-tone={STATUS_TONE[o.status]}>
                          {t.status[o.status]}
                        </span>
                      </td>
                      <td className={styles.quick}>
                        {next && (
                          <button
                            type="button"
                            className="a-btn a-btn--ghost a-btn--sm"
                            disabled={busy === o.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              changeStatus(o, next);
                            }}
                          >
                            {busy === o.id ? <span className={styles.spinner} /> : null}
                            {t.nextAction[o.status]}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Phone cards */}
            <ul className={styles.cards} key={`m-${filter}-${page}-${deferred}`}>
              {shown.map((o, i) => (
                <li key={o.id} style={{ "--i": i } as CSSProperties}>
                  <button type="button" className={styles.cardBtn} onClick={() => setParam("open", o.id)}>
                    <span className={styles.cardTop}>
                      <strong>{o.fullName}</strong>
                      <b>{f.money(o.total)}</b>
                    </span>
                    <span className={styles.cardMeta}>
                      {o.id} · {f.gov(o.governorate)} · {o.quantity}× · {f.ago(o.createdAt)}
                    </span>
                    <span className={ui.badge} data-tone={STATUS_TONE[o.status]}>
                      {t.status[o.status]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <footer className={styles.pager}>
              <span>
                {fill(t.orders.range, { from: page * PAGE + 1, to: Math.min(filtered.length, page * PAGE + PAGE), n: filtered.length })}
              </span>
              <div>
                <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setPage((p) => p - 1)} disabled={page === 0} aria-label={t.orders.prev}>
                  <AIcon name="chevronLeft" />
                </button>
                <span className={styles.pageNum}>
                  {page + 1} / {pages}
                </span>
                <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => setPage((p) => p + 1)} disabled={page >= pages - 1} aria-label={t.orders.next}>
                  <AIcon name="chevronRight" />
                </button>
              </div>
            </footer>
          </>
        )}
      </section>
      )}

      <OrderPanel order={open} busy={!!open && busy === open.id} onClose={() => setParam("open", null)} onStatus={changeStatus} />
    </>
  );
}

function ListSkeleton() {
  return (
    <div className={styles.skeleton}>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className={styles.skRow}>
          <div className="skeleton" style={{ width: 90, height: 14 }} />
          <div className="skeleton" style={{ flex: 1, height: 14, maxWidth: 220 }} />
          <div className="skeleton" style={{ width: 70, height: 14 }} />
          <div className="skeleton" style={{ width: 80, height: 22, borderRadius: 99 }} />
        </div>
      ))}
    </div>
  );
}
