import { GOVERNORATE_BY_ID } from "../governorates";
import { fill, type AdminDict, type AdminLang } from "./i18n";
import type { OrderStatus } from "./types";

export function phone(p: string) {
  return p.length === 8 ? `${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5)}` : p;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export const STATUS_TONE: Record<OrderStatus, string> = {
  new: "yellow",
  confirmed: "blue",
  shipped: "sky",
  delivered: "green",
  cancelled: "red",
};

/** The next status in the normal flow, if any. */
export function nextStatus(s: OrderStatus): OrderStatus | null {
  return s === "new" ? "confirmed" : s === "confirmed" ? "shipped" : s === "shipped" ? "delivered" : null;
}

/** Number, money, date and place formatting in the backoffice language. */
export function makeFormat(lang: AdminLang, t: AdminDict) {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const num = (n: number) => Math.round(n).toLocaleString(lang === "fr" ? "fr-FR" : "en-US");
  const shortDate = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });

  return {
    locale,
    num,
    money: (n: number) => `${n.toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { maximumFractionDigits: 1 })} ${t.currency}`,
    gov: (id: string) => GOVERNORATE_BY_ID[id]?.[lang] ?? id,
    status: (s: OrderStatus) => t.status[s],
    shortDate,
    dateTime: (iso: string) => new Date(iso).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
    /** "just now", "12 min ago", "3 h ago", "yesterday", "4 days ago", then a date. */
    ago(iso: string) {
      const s = (Date.now() - +new Date(iso)) / 1000;
      if (s < 60) return t.time.justNow;
      if (s < 3600) return fill(t.time.min, { n: Math.floor(s / 60) });
      if (s < 86400) return fill(t.time.h, { n: Math.floor(s / 3600) });
      if (s < 172800) return t.time.yesterday;
      if (s < 7 * 86400) return fill(t.time.days, { n: Math.floor(s / 86400) });
      return shortDate(iso);
    },
  };
}

export type Format = ReturnType<typeof makeFormat>;
