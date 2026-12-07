// Backoffice data: shared types, plus client-side wrappers around the server actions
// in ./actions (which do the real work against Supabase, as the signed-in admin).

import * as actions from "./actions";

export * from "./types";
import type { AdminOrder, OrderStatus } from "./types";

// Lets the shell (sidebar badge) react when orders change.
const listeners = new Set<() => void>();
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export const getDashboard = actions.getDashboard;
export const getOrders = actions.getOrders;
export const getCustomers = actions.getCustomers;
export const getProduct = actions.getProduct;
export const saveProduct = actions.saveProduct;
export const getSettings = actions.getSettings;
export const saveSettings = actions.saveSettings;
export const getNewOrdersCount = actions.getNewOrdersCount;

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<AdminOrder> {
  const order = await actions.updateOrderStatus(id, status);
  listeners.forEach((fn) => fn());
  return order;
}
