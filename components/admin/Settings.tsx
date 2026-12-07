"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { getSettings, saveSettings, type StoreSettings } from "@/lib/admin/data";
import { useT } from "./I18n";
import { AIcon } from "./icons";
import { LoadError } from "./LoadError";
import { SaveBar } from "./SaveBar";
import { useToast } from "./Toast";
import ui from "./ui.module.scss";
import styles from "./Settings.module.scss";

export function Settings({ email }: { email: string }) {
  const [saved, setSaved] = useState<StoreSettings | null>(null);
  const [draft, setDraft] = useState<StoreSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const toast = useToast();
  const { t } = useT();
  const st = t.settings;

  useEffect(() => {
    setFailed(false);
    getSettings()
      .then((s) => {
        setSaved(s);
        setDraft(s);
      })
      .catch(() => setFailed(true));
  }, [attempt]);

  const dirty = !!saved && !!draft && JSON.stringify(saved) !== JSON.stringify(draft);
  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const s = await saveSettings(draft);
      setSaved(s);
      setDraft(s);
      toast(st.saved);
    } catch {
      toast(t.common.saveFailed, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={ui.head}>
        <div>
          <h1 className={ui.title}>{st.title}</h1>
          <p className={ui.subtitle}>{st.sub}</p>
        </div>
      </div>

      {failed && !draft ? (
        <LoadError onRetry={() => setAttempt((a) => a + 1)} />
      ) : !draft ? (
        <div className={styles.grid}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={ui.card}>
              <div className="skeleton" style={{ height: 20, width: 160 }} />
              <div className="skeleton" style={{ height: 46, marginTop: 22 }} />
              <div className="skeleton" style={{ height: 46, marginTop: 14 }} />
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.grid}>
          <section className={`${ui.card} ${ui.rise}`}>
            <SectionHead icon="bag" title={st.store} text={st.storeText} />
            <div className={styles.fields}>
              <label className={ui.field}>
                <span>{st.storeName}</span>
                <input className={ui.input} value={draft.storeName} onChange={(e) => set("storeName", e.target.value)} />
              </label>
              <div className={ui.grid2}>
                <label className={ui.field}>
                  <span>{st.email}</span>
                  <input className={ui.input} type="email" value={draft.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
                </label>
                <label className={ui.field}>
                  <span>{st.phone}</span>
                  <input className={ui.input} type="tel" dir="ltr" value={draft.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
                </label>
              </div>
            </div>
          </section>

          <section className={`${ui.card} ${ui.rise}`} style={{ "--i": 1 } as CSSProperties}>
            <SectionHead icon="truck" title={st.delivery} text={st.deliveryText} />
            <div className={styles.fields}>
              <div className={ui.grid2}>
                <label className={ui.field}>
                  <span>{st.fee}</span>
                  <div className={ui.affix} data-unit>
                    <input className={ui.input} type="number" inputMode="numeric" min={0} value={draft.deliveryFee} onChange={(e) => set("deliveryFee", Math.max(0, Number(e.target.value) || 0))} />
                    <b>{t.currency}</b>
                  </div>
                </label>
                <label className={ui.field}>
                  <span>{st.time}</span>
                  <div className={ui.affix} data-unit>
                    <input className={ui.input} value={draft.deliveryDays} onChange={(e) => set("deliveryDays", e.target.value)} />
                    <b>{st.days}</b>
                  </div>
                </label>
              </div>
              <label className={ui.toggle}>
                <span>
                  <strong>{st.free}</strong>
                  <small>{st.freeText}</small>
                </span>
                <input type="checkbox" checked={draft.freeDeliveryFrom !== null} onChange={(e) => set("freeDeliveryFrom", e.target.checked ? 150 : null)} />
                <span className={ui.switch} />
              </label>
              <div className={styles.reveal} data-open={draft.freeDeliveryFrom !== null || undefined}>
                <div>
                  <label className={ui.field}>
                    <span>{st.freeFrom}</span>
                    <div className={ui.affix} data-unit>
                      <input
                        className={ui.input}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={draft.freeDeliveryFrom ?? 150}
                        onChange={(e) => set("freeDeliveryFrom", Math.max(0, Number(e.target.value) || 0))}
                        tabIndex={draft.freeDeliveryFrom === null ? -1 : undefined}
                      />
                      <b>{t.currency}</b>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section className={`${ui.card} ${ui.rise}`} style={{ "--i": 2 } as CSSProperties}>
            <SectionHead icon="sparkle" title={st.notif} text={st.notifText} />
            <label className={ui.toggle}>
              <span>
                <strong>{st.newOrders}</strong>
                <small>{st.newOrdersText}</small>
              </span>
              <input type="checkbox" checked={draft.notifyNewOrders} onChange={(e) => set("notifyNewOrders", e.target.checked)} />
              <span className={ui.switch} />
            </label>
            <label className={ui.toggle}>
              <span>
                <strong>{st.lowStock}</strong>
                <small>{st.lowStockText}</small>
              </span>
              <input type="checkbox" checked={draft.notifyLowStock} onChange={(e) => set("notifyLowStock", e.target.checked)} />
              <span className={ui.switch} />
            </label>
          </section>

          <section className={`${ui.card} ${ui.rise}`} style={{ "--i": 3 } as CSSProperties}>
            <SectionHead icon="lock" title={st.account} text={st.accountText} />
            <div className={styles.fields}>
              <label className={ui.field}>
                <span>{st.accEmail}</span>
                <input className={ui.input} value={email} disabled readOnly />
              </label>
              <div className={styles.soon}>
                <AIcon name="clock" />
                <p>
                  <strong>{st.soon}</strong>
                  {st.soonText}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={() => setDraft(saved)} />
    </>
  );
}

function SectionHead({ icon, title, text }: { icon: React.ComponentProps<typeof AIcon>["name"]; title: string; text: string }) {
  return (
    <div className={styles.sectionHead}>
      <span>
        <AIcon name={icon} />
      </span>
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </div>
  );
}
