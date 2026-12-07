// Everything about an order that isn't UI: the shape of the data, pricing,
// validation, and the call that "places" it.
//
// Nothing is saved yet. When Supabase is added, only `placeOrder` needs to
// change: insert the row and return what the database gives back.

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

export function clampQuantity(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(site.maxQuantity, Math.max(1, Math.round(n)));
}

export function pricing(quantity: number) {
  const subtotal = clampQuantity(quantity) * site.unitPrice;
  return { subtotal, deliveryFee: site.deliveryFee, total: subtotal + site.deliveryFee };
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
      return value.length >= 3 && /\s/.test(value) ? null : "name";
    case "phone":
      return normalizePhone(value) ? null : "phone";
    case "email":
      return value === "" || EMAIL.test(value) ? null : "email";
    case "governorate":
      return GOVERNORATE_BY_ID[value] ? null : "governorate";
    case "city":
      return value.length >= 2 ? null : "city";
    case "address":
      return value.length >= 5 ? null : "address";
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

function orderId(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I/L mix-ups over the phone
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "WH-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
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
    note: details.note.trim(),
  };
}

/**
 * Places the order. For now it only waits a moment and builds the receipt.
 * TODO(supabase): insert into an `orders` table and return the stored row.
 */
export async function placeOrder(details: OrderDetails): Promise<PlacedOrder> {
  const clean = cleanOrder(details);
  const errors = validateOrder(clean);
  if (Object.keys(errors).length > 0) throw new Error("Order is not valid");

  await new Promise((resolve) => setTimeout(resolve, 1400));

  return {
    ...clean,
    ...pricing(clean.quantity),
    id: orderId(),
    payment: "cash_on_delivery",
    createdAt: new Date().toISOString(),
  };
}
