// Cookie-free client for public reads (price, availability) on cached pages.

import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./server";

export type StoreInfo = {
  price: number;
  deliveryFee: number;
  freeDeliveryFrom: number | null;
  deliveryDays: string;
  available: boolean;
  maxQuantity: number;
};

export function publicClient() {
  const { url, key } = supabaseEnv();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Live price and availability. Never throws: falls back to "unavailable". */
export async function getStoreInfo(): Promise<StoreInfo> {
  try {
    const { data, error } = await publicClient().rpc("store_info");
    if (error || !data) throw error ?? new Error("no store info");
    return data as StoreInfo;
  } catch (e) {
    console.error("[store_info]", e);
    return { price: 0, deliveryFee: 0, freeDeliveryFrom: null, deliveryDays: "", available: false, maxQuantity: 0 };
  }
}
