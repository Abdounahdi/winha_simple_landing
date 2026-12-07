"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { AdminOrder, OrderStatus } from "@/lib/admin/data";
import { STATUS_TONE, nextStatus, phone } from "@/lib/admin/format";
import { fill } from "@/lib/admin/i18n";
import { useT } from "./I18n";
import { AIcon } from "./icons";
import { useToast } from "./Toast";
import ui from "./ui.module.scss";
import styles from "./OrderPanel.module.scss";

const FLOW: OrderStatus[] = ["new", "confirmed", "shipped", "delivered"];

/**
 * Order details. A side panel on desktop, a sheet from the bottom on phones.
 * Stays mounted so it can slide out, showing the last order while it leaves.
 */
export function OrderPanel({
  order,
  busy,
  onClose,
  onStatus,
}: {
  order: AdminOrder | null;
  busy: boolean;
  onClose: () => void;
  onStatus: (o: AdminOrder, s: OrderStatus) => void;
}) {
  const [last, setLast] = useState(order);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const toast = useToast();
  const { t, f } = useT();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);

  if (order && order !== last) setLast(order);
  const o = order ?? last;
  const open = !!order;

  useEffect(() => setConfirmCancel(false), [order?.id]);

  // Focus moves into the panel and back to where it was on close.
  useEffect(() => {
    if (open) {
      opener.current = document.activeElement;
      closeBtn.current?.focus({ preventScroll: true });
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    } else if (opener.current instanceof HTMLElement) {
      opener.current.focus({ preventScroll: true });
    }
  }, [open, onClose]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(fill(t.common.copied, { what }));
    } catch {
      toast(t.common.copyFailed, "error");
    }
  };

  const step = o ? (o.status === "cancelled" ? -1 : FLOW.indexOf(o.status)) : 0;
  const next = o ? nextStatus(o.status) : null;
  const fullAddress = o ? `${o.address}, ${o.city}, ${f.gov(o.governorate)}` : "";

  return (
    <>
      <div className={styles.backdrop} data-open={open || undefined} onClick={onClose} aria-hidden="true" />
      <aside className={styles.panel} data-open={open || undefined} role="dialog" aria-modal="true" aria-label={o ? fill(t.panel.order, { id: o.id }) : t.panel.orderTitle} inert={!open}>
        {o && (
          <>
            <header className={styles.head}>
              <span className={styles.grip} aria-hidden="true" />
              <div>
                <p className={styles.id}>{o.id}</p>
                <p className={styles.when}>{f.dateTime(o.createdAt)}</p>
              </div>
              <span className={ui.badge} data-tone={STATUS_TONE[o.status]}>
                {t.status[o.status]}
              </span>
              <button ref={closeBtn} type="button" className={styles.close} onClick={onClose} aria-label={t.common.close}>
                <AIcon name="close" />
              </button>
            </header>

            <div className={styles.body} key={o.id}>
              {/* Progress */}
              {o.status === "cancelled" ? (
                <p className={styles.cancelled}>
                  <AIcon name="alert" /> {t.panel.cancelledNote}
                </p>
              ) : (
                <ol className={styles.steps} style={{ "--p": step / (FLOW.length - 1) } as CSSProperties}>
                  {FLOW.map((s, i) => (
                    <li key={s} data-done={i <= step || undefined} data-current={i === step || undefined}>
                      <span>{i < step || s === "delivered" && i === step ? <AIcon name="check" /> : i + 1}</span>
                      {t.status[s]}
                    </li>
                  ))}
                </ol>
              )}

              {/* Customer */}
              <section className={styles.block}>
                <h3>{t.panel.customer}</h3>
                <p className={styles.name}>{o.fullName}</p>
                <div className={styles.contact}>
                  <a href={`tel:+216${o.phone}`} className="a-btn a-btn--dark">
                    <AIcon name="phone" />
                    <span dir="ltr">{phone(o.phone)}</span>
                  </a>
                  <button type="button" className="a-btn a-btn--ghost" onClick={() => copy(o.phone, t.panel.phone)} aria-label={t.panel.copyPhone}>
                    <AIcon name="copy" />
                  </button>
                </div>
                {o.email && (
                  <a href={`mailto:${o.email}`} className={styles.mail}>
                    <AIcon name="mail" />
                    {o.email}
                  </a>
                )}
              </section>

              {/* Delivery */}
              <section className={styles.block}>
                <h3>{t.panel.deliverTo}</h3>
                <div className={styles.address}>
                  <AIcon name="pin" />
                  <p>
                    {o.address}
                    <br />
                    {o.city}, {f.gov(o.governorate)}
                  </p>
                  <button type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => copy(fullAddress, t.panel.address)}>
                    <AIcon name="copy" />
                    {t.common.copy}
                  </button>
                </div>
                {o.note && (
                  <p className={styles.note}>
                    <b>{t.panel.note}</b> {o.note}
                  </p>
                )}
              </section>

              {/* Items */}
              <section className={styles.block}>
                <h3>{t.panel.orderTitle}</h3>
                <dl className={styles.lines}>
                  <div>
                    <dt>{fill(t.panel.items, { n: o.quantity })}</dt>
                    <dd>{f.money(o.quantity * o.unitPrice)}</dd>
                  </div>
                  <div>
                    <dt>{t.panel.delivery}</dt>
                    <dd>{f.money(o.deliveryFee)}</dd>
                  </div>
                  <div className={styles.total}>
                    <dt>{t.panel.collect}</dt>
                    <dd>{f.money(o.total)}</dd>
                  </div>
                </dl>
              </section>

              {/* History */}
              <section className={styles.block}>
                <h3>{t.panel.history}</h3>
                <ul className={styles.history}>
                  {[...o.history].reverse().map((h, i) => (
                    <li key={`${h.status}-${h.at}`} style={{ "--i": i } as CSSProperties}>
                      <i data-tone={STATUS_TONE[h.status]} />
                      <span>{t.status[h.status]}</span>
                      <time>{f.dateTime(h.at)}</time>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {(next || o.status === "new" || o.status === "confirmed") && (
              <footer className={styles.foot}>
                {confirmCancel ? (
                  <div className={styles.sure}>
                    <span>{t.panel.cancelQ}</span>
                    <button type="button" className="a-btn a-btn--ghost" onClick={() => setConfirmCancel(false)}>
                      {t.panel.keep}
                    </button>
                    <button
                      type="button"
                      className={`a-btn ${styles.danger}`}
                      disabled={busy}
                      onClick={() => {
                        onStatus(o, "cancelled");
                        setConfirmCancel(false);
                      }}
                    >
                      {t.panel.yesCancel}
                    </button>
                  </div>
                ) : (
                  <>
                    {(o.status === "new" || o.status === "confirmed") && (
                      <button type="button" className={`a-btn a-btn--ghost ${styles.cancelBtn}`} onClick={() => setConfirmCancel(true)}>
                        {t.panel.cancel}
                      </button>
                    )}
                    {next && (
                      <button type="button" className={`a-btn a-btn--primary ${styles.nextBtn}`} disabled={busy} onClick={() => onStatus(o, next)}>
                        {busy ? <span className={styles.spinner} /> : <AIcon name={next === "confirmed" ? "check" : next === "shipped" ? "truck" : "box"} />}
                        {t.nextAction[o.status]}
                      </button>
                    )}
                  </>
                )}
              </footer>
            )}
          </>
        )}
      </aside>
    </>
  );
}
