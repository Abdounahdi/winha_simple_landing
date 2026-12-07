"use server";

import { publicClient } from "./supabase/public";
import { cleanOrder, validateOrder, type OrderDetails, type PlacedOrder } from "./order";

export type PlaceResult = { ok: true; order: PlacedOrder } | { ok: false; error: "invalid" | "unavailable" | "out_of_stock" | "failed" };

/**
 * Saves an order. The fields are checked here and again by the database;
 * the price and delivery fee come from the database, never from the browser.
 */
export async function placeOrderAction(details: OrderDetails, lang: string): Promise<PlaceResult> {
  const clean = cleanOrder(details);
  if (Object.keys(validateOrder(clean)).length > 0) return { ok: false, error: "invalid" };

  try {
    const { data, error } = await publicClient().rpc("place_order", {
      p_full_name: clean.fullName,
      p_phone: clean.phone,
      p_email: clean.email,
      p_governorate: clean.governorate,
      p_city: clean.city,
      p_address: clean.address,
      p_note: clean.note,
      p_quantity: clean.quantity,
      p_lang: lang,
    });

    if (error) {
      if (error.message === "unavailable") return { ok: false, error: "unavailable" };
      if (error.message === "out_of_stock") return { ok: false, error: "out_of_stock" };
      if (error.code === "23514" || error.message === "invalid_quantity") return { ok: false, error: "invalid" };
      console.error("[place_order]", error);
      return { ok: false, error: "failed" };
    }

    const r = data as { id: string; createdAt: string; unitPrice: number; deliveryFee: number; subtotal: number; total: number };
    return {
      ok: true,
      order: { ...clean, id: r.id, createdAt: r.createdAt, subtotal: r.subtotal, deliveryFee: r.deliveryFee, total: r.total, payment: "cash_on_delivery" },
    };
  } catch (e) {
    console.error("[place_order]", e);
    return { ok: false, error: "failed" };
  }
}
