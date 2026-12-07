"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AIcon } from "./icons";
import styles from "./Toast.module.scss";

type Toast = { id: number; text: string; tone: "ok" | "error"; leaving?: boolean };

const ToastContext = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

export const useToast = () => useContext(ToastContext);

/** Small confirmation bubbles, bottom of the screen, gone after a few seconds. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 3200);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3550);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className={styles.stack} role="status" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className={styles.toast} data-tone={t.tone} data-leaving={t.leaving || undefined}>
            <span className={styles.icon}>
              <AIcon name={t.tone === "ok" ? "check" : "alert"} />
            </span>
            {t.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
