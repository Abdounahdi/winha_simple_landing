"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { getProduct, saveProduct, type ProductInfo } from "@/lib/admin/data";
import { images } from "@/lib/images";
import { roundPrice } from "@/lib/order";
import { site } from "@/lib/site";
import { useT } from "./I18n";
import { AIcon } from "./icons";
import { CountUp } from "./motion";
import { LoadError } from "./LoadError";
import { SaveBar } from "./SaveBar";
import { useToast } from "./Toast";
import ui from "./ui.module.scss";
import styles from "./Product.module.scss";

export function Product() {
  const [saved, setSaved] = useState<ProductInfo | null>(null);
  const [draft, setDraft] = useState<ProductInfo | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const toast = useToast();
  const { t, f } = useT();

  useEffect(() => {
    setFailed(false);
    getProduct()
      .then((p) => {
        setSaved(p);
        setDraft(p);
      })
      .catch(() => setFailed(true));
  }, [attempt]);

  const dirty = !!saved && !!draft && JSON.stringify(saved) !== JSON.stringify(draft);
  const set = <K extends keyof ProductInfo>(key: K, value: ProductInfo[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const intField = (key: "stock" | "lowStockAt") => (e: React.ChangeEvent<HTMLInputElement>) => set(key, Math.max(0, Math.floor(Number(e.target.value) || 0)));

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const p = await saveProduct(draft);
      setSaved(p);
      setDraft(p);
      toast(t.product.saved);
    } catch {
      toast(t.common.saveFailed, "error");
    } finally {
      setSaving(false);
    }
  };

  if (failed && !draft) {
    return (
      <>
        <Header />
        <LoadError onRetry={() => setAttempt((a) => a + 1)} />
      </>
    );
  }

  if (!draft || !saved) {
    return (
      <>
        <Header />
        <div className={styles.grid}>
          <div className={`${ui.card} ${styles.preview}`}>
            <div className="skeleton" style={{ aspectRatio: "4 / 3", borderRadius: 16 }} />
            <div className="skeleton" style={{ height: 22, width: "70%", marginTop: 18 }} />
            <div className="skeleton" style={{ height: 14, width: "40%", marginTop: 10 }} />
          </div>
          <div className={styles.side}>
            {[0, 1].map((i) => (
              <div key={i} className={ui.card}>
                <div className="skeleton" style={{ height: 20, width: 140 }} />
                <div className="skeleton" style={{ height: 46, marginTop: 22 }} />
                <div className="skeleton" style={{ height: 46, marginTop: 14 }} />
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  const low = draft.stock <= draft.lowStockAt;
  const stockChange = draft.stock - saved.stock;

  return (
    <>
      <Header />
      <div className={styles.grid}>
        <section className={`${ui.card} ${ui.rise} ${styles.preview}`}>
          <div className={styles.photo}>
            <Image src={images.gallery[1]} alt={t.product.photoAlt} placeholder="blur" sizes="(min-width: 1100px) 440px, 100vw" />
            <span className={styles.live} data-on={draft.active || undefined}>
              {draft.active ? t.product.onSale : t.product.hidden}
            </span>
          </div>
          <h2 className={styles.name}>{draft.name}</h2>
          <p className={styles.sku}>SKU {draft.sku}</p>
          <dl className={styles.facts}>
            <div>
              <dt>{t.product.price}</dt>
              <dd>{f.money(draft.price)}</dd>
            </div>
            <div>
              <dt>{t.product.sold}</dt>
              <dd>
                <CountUp value={saved.soldAllTime} />
              </dd>
            </div>
            <div>
              <dt>{t.product.revenue}</dt>
              <dd>
                <CountUp value={saved.soldAllTime * saved.price} format={f.money} delay={120} />
              </dd>
            </div>
          </dl>
          <a href={`/${f.locale.startsWith("fr") ? "fr" : "en"}${site.orderPath}`} target="_blank" rel="noreferrer" className={ui.link}>
            {t.product.openOrder} <AIcon name="external" />
          </a>
        </section>

        <div className={styles.side}>
          <section className={`${ui.card} ${ui.rise}`} style={{ "--i": 1 } as CSSProperties} data-low={low || undefined}>
            <div className={ui.cardHead}>
              <div>
                <h2>{t.product.stock}</h2>
                <p>{t.product.stockSub}</p>
              </div>
              {low && (
                <span className={ui.badge} data-tone="red">
                  {t.product.low}
                </span>
              )}
            </div>

            <div className={styles.stockRow}>
              <button type="button" className={styles.stepBtn} onClick={() => set("stock", Math.max(0, draft.stock - 1))} aria-label={t.product.less}>
                −
              </button>
              <label className={styles.stockInput}>
                <span className="visually-hidden">{t.product.inStock}</span>
                <input type="number" inputMode="numeric" min={0} value={draft.stock} onChange={intField("stock")} />
                {stockChange !== 0 && (
                  <small data-up={stockChange > 0 || undefined}>
                    {stockChange > 0 ? "+" : ""}
                    {stockChange}
                  </small>
                )}
              </label>
              <button type="button" className={styles.stepBtn} onClick={() => set("stock", draft.stock + 1)} aria-label={t.product.more}>
                +
              </button>
            </div>
            <div className={styles.quickAdd}>
              <span>{t.product.delivery}</span>
              {[10, 50, 100].map((n) => (
                <button key={n} type="button" className="a-btn a-btn--ghost a-btn--sm" onClick={() => set("stock", draft.stock + n)}>
                  +{n}
                </button>
              ))}
            </div>

            <label className={ui.field} style={{ marginTop: 18 }}>
              <span>{t.product.warn}</span>
              <div className={ui.affix} data-unit>
                <input className={ui.input} type="number" inputMode="numeric" min={0} value={draft.lowStockAt} onChange={intField("lowStockAt")} />
                <b>{t.product.games}</b>
              </div>
              <small>{t.product.warnHint}</small>
            </label>
          </section>

          <section className={`${ui.card} ${ui.rise}`} style={{ "--i": 2 } as CSSProperties}>
            <div className={ui.cardHead}>
              <div>
                <h2>{t.product.priceVis}</h2>
              </div>
            </div>
            <div className={ui.grid2}>
              <label className={ui.field}>
                <span>{t.product.pricePer}</span>
                <div className={ui.affix} data-unit>
                  <input className={ui.input} type="number" inputMode="decimal" min={0} step={0.1} value={draft.price} onChange={(e) => set("price", Math.max(0, roundPrice(Number(e.target.value) || 0)))} />
                  <b>{t.currency}</b>
                </div>
              </label>
              <label className={ui.field}>
                <span>{t.product.name}</span>
                <input className={ui.input} value={draft.name} onChange={(e) => set("name", e.target.value)} />
              </label>
            </div>
            <label className={ui.toggle} style={{ marginTop: 8 }}>
              <span>
                <strong>{t.product.onSale}</strong>
                <small>{t.product.onSaleHint}</small>
              </span>
              <input type="checkbox" checked={draft.active} onChange={(e) => set("active", e.target.checked)} />
              <span className={ui.switch} />
            </label>
          </section>
        </div>
      </div>

      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={() => setDraft(saved)} />
    </>
  );
}

function Header() {
  const { t } = useT();
  return (
    <div className={ui.head}>
      <div>
        <h1 className={ui.title}>{t.product.title}</h1>
        <p className={ui.subtitle}>{t.product.sub}</p>
      </div>
    </div>
  );
}
