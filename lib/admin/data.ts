// Backoffice data: shared types, plus client-side wrappers around the server actions
// in ./actions (which do the real work against Supabase, as the signed-in admin).

import * as actions from "./actions";
import * as demo from "./demo";

export * from "./types";
import type { AdminOrder, OrderStatus, ProductInfo, Range, StoreSettings, TextChange } from "./types";

// Lets the shell (sidebar badge) react when orders change.
const listeners = new Set<() => void>();
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// ─── Demo mode ──────────────────────────────────────────────────────
// A per-browser switch to preview the backoffice with generated data.
// Off by default; while on, nothing is read from or written to Supabase.

// Kept in a cookie so the server can hand the choice to the first render
// (no flash of real data before demo data, or the other way round).
export const DEMO_COOKIE = "winha_admin_demo";
let demoOn = false;

/** Sets which source the data functions use. `remember` also saves the choice for a year. */
export function setDataSource(on: boolean, remember = false) {
  demoOn = on;
  if (remember) document.cookie = `${DEMO_COOKIE}=${on ? 1 : 0}; path=/admin; max-age=31536000; samesite=lax`;
}

const source = () => (demoOn ? demo : actions);

export const getDashboard = (range: Range) => source().getDashboard(range);
export const getOrders = () => source().getOrders();
export const getCustomers = () => source().getCustomers();
export const getProduct = () => source().getProduct();
export const saveProduct = (patch: Partial<ProductInfo>) => source().saveProduct(patch);
export const getSettings = () => source().getSettings();
export const saveSettings = (patch: Partial<StoreSettings>) => source().saveSettings(patch);
export const getNewOrdersCount = () => source().getNewOrdersCount();
export const getTextEdits = () => source().getTextEdits();
export const saveTextEdits = (changes: TextChange[]) => source().saveTextEdits(changes);

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<AdminOrder> {
  const order = await source().updateOrderStatus(id, status);
  listeners.forEach((fn) => fn());
  return order;
}
