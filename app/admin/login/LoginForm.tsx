"use client";

import { useActionState, useState } from "react";
import { useT } from "@/components/admin/I18n";
import { AIcon } from "@/components/admin/icons";
import { login, type LoginState } from "./actions";
import styles from "./login.module.scss";

const initial: LoginState = { error: null, email: "", attempt: 0 };

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, initial);
  const [show, setShow] = useState(false);
  const { t } = useT();

  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="next" value={next} />

      <label className={styles.field}>
        <span>{t.login.email}</span>
        <span className={styles.inputWrap}>
          <AIcon name="mail" />
          <input
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            defaultValue={state.email}
            placeholder="you@winha.tn"
            aria-invalid={state.error === "invalid" || undefined}
          />
        </span>
      </label>

      <label className={styles.field}>
        <span>{t.login.password}</span>
        <span className={styles.inputWrap}>
          <AIcon name="lock" />
          <input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            aria-invalid={state.error === "invalid" || undefined}
          />
          <button type="button" className={styles.reveal} onClick={() => setShow((s) => !s)} aria-label={show ? t.login.hide : t.login.show}>
            <AIcon name={show ? "eyeOff" : "eye"} />
          </button>
        </span>
      </label>

      <div className={styles.errorSlot} aria-live="polite">
        {/* keyed by attempt so the shake replays on every failed try */}
        {state.error && (
          <p key={state.attempt} className={styles.error}>
            <AIcon name="alert" />
            {state.error === "invalid" ? t.login.invalid : t.login.config}
          </p>
        )}
      </div>

      <button type="submit" className={`a-btn a-btn--primary ${styles.submit}`} disabled={pending}>
        {pending ? <span className={styles.spinner} aria-hidden="true" /> : null}
        {pending ? t.login.submitting : t.login.submit}
        {!pending && <AIcon name="arrowRight" />}
      </button>
    </form>
  );
}
