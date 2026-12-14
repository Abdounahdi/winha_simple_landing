// Everything about an order that isn't UI: the shape of the data, pricing and
// validation. Saving happens in ./order-actions (server) through Supabase.

import { GOVERNORATE_BY_ID } from "./governorates";
import { site } from "./site";

export type OrderDetails = {
  quantity: number;
  fullName: string;
  phone: string;
  email: string; // optional, "" when empty
  governorate: string; // id from lib/governorates
  city: string;
  address: string;
  note: string; // optional, "" when empty
};

export type PlacedOrder = OrderDetails & {
  id: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  payment: "cash_on_delivery";
  createdAt: string;
};

export type OrderField = Exclude<keyof OrderDetails, "quantity">;

/** Keys into the `order.errors` dictionary. */
export type OrderError = "name" | "phone" | "email" | "governorate" | "city" | "address";

export const emptyOrder: OrderDetails = {
  quantity: 1,
  fullName: "",
  phone: "",
  email: "",
  governorate: "",
  city: "",
  address: "",
  note: "",
};

export function clampQuantity(n: number, max: number = site.maxQuantity): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(Math.max(1, max), Math.max(1, Math.round(n)));
}

/** Prices have at most one decimal (e.g. 59.5): round away float noise like 179.70000000000002. */
export const roundPrice = (n: number) => Math.round(n * 10) / 10;

/** Live prices, as given by the store_info() database function. */
export type Prices = { price: number; deliveryFee: number; freeDeliveryFrom: number | null };

/** Same rule as the database: free delivery once the subtotal reaches the threshold. */
export function pricing(quantity: number, prices: Prices) {
  const subtotal = roundPrice(clampQuantity(quantity) * prices.price);
  const free = prices.freeDeliveryFrom !== null && subtotal >= prices.freeDeliveryFrom;
  const deliveryFee = free ? 0 : prices.deliveryFee;
  return { subtotal, deliveryFee, total: roundPrice(subtotal + deliveryFee) };
}

/**
 * Tunisian numbers are 8 digits. Accepts spaces, dashes and an optional
 * +216 / 00216 prefix, and returns the bare 8 digits (or null if invalid).
 */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+216")) digits = digits.slice(4);
  else if (digits.startsWith("00216")) digits = digits.slice(5);
  return /^[2-9]\d{7}$/.test(digits) ? digits : null;
}

/** "22123456" -> "22 123 456", the way Tunisian numbers are usually written. */
export function formatPhone(digits: string): string {
  return digits.replace(/^(\d{2})(\d{3})(\d{3})$/, "$1 $2 $3");
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateField(field: OrderField, details: OrderDetails): OrderError | null {
  const value = details[field].trim();
  switch (field) {
    case "fullName":
      return value.length >= 3 && value.length <= 120 && /\s/.test(value) ? null : "name";
    case "phone":
      return normalizePhone(value) ? null : "phone";
    case "email":
      return value === "" || (value.length <= 200 && EMAIL.test(value)) ? null : "email";
    case "governorate":
      return GOVERNORATE_BY_ID[value] ? null : "governorate";
    case "city":
      return value.length >= 2 && value.length <= 80 ? null : "city";
    case "address":
      return value.length >= 5 && value.length <= 300 ? null : "address";
    case "note":
      return null;
  }
}

/** Fields in the order they appear on the page, so the first error gets focus. */
export const FIELD_ORDER: OrderField[] = ["fullName", "phone", "email", "governorate", "city", "address", "note"];

export function validateOrder(details: OrderDetails): Partial<Record<OrderField, OrderError>> {
  const errors: Partial<Record<OrderField, OrderError>> = {};
  for (const field of FIELD_ORDER) {
    const error = validateField(field, details);
    if (error) errors[field] = error;
  }
  return errors;
}

/** Clean the raw form values into what would be stored. */
export function cleanOrder(details: OrderDetails): OrderDetails {
  return {
    quantity: clampQuantity(details.quantity),
    fullName: details.fullName.trim().replace(/\s+/g, " "),
    phone: normalizePhone(details.phone) ?? details.phone.trim(),
    email: details.email.trim().toLowerCase(),
    governorate: details.governorate,
    city: details.city.trim(),
    address: details.address.trim(),
    note: details.note.trim().slice(0, 500),
  };
}
