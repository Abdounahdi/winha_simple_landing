"use client";

import Image from "next/image";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { type Dictionary, type Locale } from "@/lib/i18n";
import { GOVERNORATES } from "@/lib/governorates";
import { images } from "@/lib/images";
import {
  clampQuantity,
  emptyOrder,
  FIELD_ORDER,
  pricing,
  roundPrice,
  type Prices,
  validateOrder,
  type OrderDetails,
  type OrderField,
  type PlacedOrder,
} from "@/lib/order";
import { placeOrderAction } from "@/lib/order-actions";
import { site } from "@/lib/site";
import { Icon } from "../Icon";
import styles from "./OrderForm.module.scss";

type Props = {
  t: Dictionary["order"];
  lang: Locale;
  prices: Prices;
  maxQuantity: number;
  onPlaced: (order: PlacedOrder) => void;
};

type Status = "idle" | "placing" | "failed" | "soldOut";

export function OrderForm({ t, lang, prices, maxQuantity, onPlaced }: Props) {
  const [values, setValues] = useState<OrderDetails>(emptyOrder);
  const [touched, setTouched] = useState<Set<OrderField>>(() => new Set());
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;

  const errors = useMemo(() => validateOrder(values), [values]);
  const visibleError = (f: OrderField) => (attempted || touched.has(f) ? errors[f] : undefined);
  const hasErrors = Object.keys(errors).length > 0;
  const price = pricing(values.quantity, prices);
  const money = (n: number) => `${roundPrice(n)} ${t.currency}`;
  const placing = status === "placing";

  // Once everything is fixed after a failed attempt, the summary goes away by itself.
  useEffect(() => {
    if (attempted && !hasErrors) setAttempted(false);
  }, [attempted, hasErrors]);

  const set = (f: keyof OrderDetails, v: string | number) => setValues((prev) => ({ ...prev, [f]: v }));
  const touch = (f: OrderField) => setTouched((prev) => (prev.has(f) ? prev : new Set(prev).add(f)));

  // Shared props for every text field: wiring for value, errors and screen readers.
  const field = (f: OrderField, hint?: boolean) => {
    const error = visibleError(f);
    const describedBy = [hint && id(`${f}-hint`), error && id(`${f}-error`)].filter(Boolean).join(" ");
    return {
      id: id(f),
      name: f,
      value: values[f],
      onChange: (e: { target: { value: string } }) => set(f, e.target.value),
      // Don't flag an empty field just because someone tabbed past it.
      onBlur: () => values[f].trim() !== "" && touch(f),
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy || undefined,
    };
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (placing) return;

    if (hasErrors) {
      setAttempted(true);
      const first = FIELD_ORDER.find((f) => errors[f]);
      if (first) {
        const el = document.getElementById(id(first));
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      return;
    }

    setStatus("placing");
    try {
      const result = await placeOrderAction(values, lang);
      if (result.ok) onPlaced(result.order);
      else setStatus(result.error === "out_of_stock" || result.error === "unavailable" ? "soldOut" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  const errorText = (f: OrderField) => {
    const error = visibleError(f);
    return <Reveal id={id(`${f}-error`)} className={styles.error} message={error ? t.errors[error] : null} />;
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate aria-busy={placing}>
      <fieldset className={styles.fields} disabled={placing}>
        {/* 1 · Quantity */}
        <Step n={1} title={t.steps.quantity}>
          {/* A cart line: what you're buying on one side, how many on the other. */}
          <div className={styles.quantityRow}>
            <div className={styles.item}>
              <Image src={images.gallery[3]} alt="" placeholder="blur" width={56} height={56} className={styles.itemThumb} />
              <p className={styles.itemText}>
                <strong>{lang === "ar" ? site.arabicName : site.name}</strong>
                <span>
                  {money(prices.price)} {t.each}
                </span>
              </p>
            </div>
            <div className={styles.stepper} role="group" aria-label={t.quantity}>
              <button
                type="button"
                onClick={() => set("quantity", clampQuantity(values.quantity - 1, maxQuantity))}
                disabled={values.quantity <= 1}
                aria-label={t.decrease}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 12h12" />
                </svg>
              </button>
              <output aria-live="polite" aria-label={t.quantity}>
                {values.quantity}
              </output>
              <button
                type="button"
                onClick={() => set("quantity", clampQuantity(values.quantity + 1, maxQuantity))}
                disabled={values.quantity >= maxQuantity}
                aria-label={t.increase}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 12h12M12 6v12" />
                </svg>
              </button>
            </div>
          </div>
        </Step>

        {/* 2 · Contact */}
        <Step n={2} title={t.steps.details}>
          <div className={styles.field}>
            <label htmlFor={id("fullName")}>{t.fullName}</label>
            <input {...field("fullName")} type="text" autoComplete="name" maxLength={80} placeholder={t.fullNamePlaceholder} enterKeyHint="next" />
            {errorText("fullName")}
          </div>

          <div className={styles.field}>
            <label htmlFor={id("phone")}>{t.phone}</label>
            <div className={styles.phone} dir="ltr">
              <span aria-hidden="true">+216</span>
              <input
                {...field("phone", true)}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                maxLength={17}
                placeholder={t.phonePlaceholder}
                enterKeyHint="next"
              />
            </div>
            <p id={id("phone-hint")} className={styles.hint}>
              {t.phoneHint}
            </p>
            {errorText("phone")}
          </div>

          <div className={styles.field}>
            <label htmlFor={id("email")}>
              {t.email} <span className={styles.optional}>({t.optional})</span>
            </label>
            <input {...field("email")} type="email" inputMode="email" autoComplete="email" placeholder={t.emailPlaceholder} dir="ltr" enterKeyHint="next" />
            {errorText("email")}
          </div>
        </Step>

        {/* 3 · Address */}
        <Step n={3} title={t.steps.delivery}>
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor={id("governorate")}>{t.governorate}</label>
              <div className={styles.select}>
                <select
                  {...field("governorate")}
                  // A choice is a deliberate action, so validate straight away.
                  onChange={(e) => {
                    set("governorate", e.target.value);
                    touch("governorate");
                  }}
                  autoComplete="address-level1"
                  data-empty={values.governorate === "" || undefined}
                >
                  <option value="" disabled>
                    {t.governoratePlaceholder}
                  </option>
                  {GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g[lang]}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" />
              </div>
              {errorText("governorate")}
            </div>

            <div className={styles.field}>
              <label htmlFor={id("city")}>{t.city}</label>
              <input {...field("city")} type="text" autoComplete="address-level2" placeholder={t.cityPlaceholder} enterKeyHint="next" />
              {errorText("city")}
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor={id("address")}>{t.address}</label>
            <input {...field("address")} type="text" autoComplete="street-address" placeholder={t.addressPlaceholder} enterKeyHint="next" />
            {errorText("address")}
          </div>

          <div className={styles.field}>
            <label htmlFor={id("note")}>
              {t.note} <span className={styles.optional}>({t.optional})</span>
            </label>
            <textarea {...field("note")} rows={2} placeholder={t.notePlaceholder} maxLength={300} />
          </div>
        </Step>

        {/* 4 · Payment */}
        <Step n={4} title={t.steps.payment}>
          <label className={styles.cod}>
            <input type="radio" name="payment" value="cash_on_delivery" checked readOnly />
            <span className={styles.codIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
                <circle cx="12" cy="12" r="2.6" />
                <path d="M6 9.5v5M18 9.5v5" />
              </svg>
            </span>
            <span className={styles.codText}>
              <strong>{t.cod}</strong>
              <span>{t.codText}</span>
            </span>
            <span className={styles.codCheck} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          </label>
        </Step>
      </fieldset>

      {/* Summary + submit */}
      <div className={styles.summary} aria-label={t.summary} role="group">
        <dl>
          <div>
            <dt>
              {t.subtotal} <span className={styles.times}>× {values.quantity}</span>
            </dt>
            <dd>{money(price.subtotal)}</dd>
          </div>
          <div>
            <dt>{t.delivery}</dt>
            <dd>{price.deliveryFee === 0 ? <span className={styles.free}>{t.freeDelivery}</span> : money(price.deliveryFee)}</dd>
          </div>
          <div className={styles.totalRow}>
            <dt>{t.total}</dt>
            <dd>{money(price.total)}</dd>
          </div>
        </dl>
      </div>

      <div aria-live="assertive" className={styles.alerts}>
        <Reveal className={styles.alert} message={attempted && hasErrors ? t.errorSummary : null} />
        <Reveal className={styles.alert} message={status === "failed" ? t.failed : status === "soldOut" ? t.soldOut : null} />
      </div>

      {/* On phones this bar sticks to the bottom of the screen while you fill the form.
          The total rides inside the button so there's one clear thing to tap. */}
      <div className={styles.submitBar}>
        <button type="submit" className={`btn btn--primary ${styles.submit}`} data-placing={placing || undefined} disabled={placing}>
          {placing ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              {t.placing}
            </>
          ) : (
            <>
              <span className={styles.submitLabel}>
                {t.submit}
                <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </span>
              <span className={styles.submitPrice}>{money(price.total)}</span>
            </>
          )}
        </button>
      </div>

      <p className={styles.privacy}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="10" rx="2" />
          <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
        </svg>
        {t.privacy}
      </p>
    </form>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className={styles.step} aria-labelledby={`order-step-${n}`}>
      <h2 id={`order-step-${n}`} className={styles.stepTitle}>
        <span className={styles.stepNum} aria-hidden="true">
          {n}
        </span>
        {title}
      </h2>
      <div className={styles.stepBody}>{children}</div>
    </section>
  );
}

/**
 * An error line that fades and slides open, and closes the same way instead of
 * vanishing. It keeps showing the last message while it closes.
 */
function Reveal({ id, className, message }: { id?: string; className: string; message: string | null }) {
  const [shown, setShown] = useState(message);
  if (message && message !== shown) setShown(message);

  return (
    <div className={styles.reveal} data-open={message ? true : undefined} aria-hidden={message ? undefined : true}>
      <div className={styles.revealInner}>
        {shown && (
          <p id={message ? id : undefined} className={className}>
            <ErrorIcon />
            {shown}
          </p>
        )}
      </div>
    </div>
  );
}

function ErrorIcon() {
  return (
    <svg className={styles.errorIcon} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 7.5v5.5M12 16.4v.1" />
    </svg>
  );
}
