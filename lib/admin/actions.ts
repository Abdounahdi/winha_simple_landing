"use server";

// Backoffice server actions. Every one checks that the caller is a signed-in admin,
// then talks to Supabase with *their* session, so the database policies apply too.

import { revalidatePath } from "next/cache";
import { requireAdmin } from "./auth";
import { buildDashboard, dayStart } from "./stats";
import { STATUSES, type AdminOrder, type Customer, type Dashboard, type OrderStatus, type ProductInfo, type Range, type StoreSettings } from "./types";

type Db = Awaited<ReturnType<typeof requireAdmin>>;

const ORDER_COLUMNS = "id, created_at, status, full_name, phone, email, governorate, city, address, note, quantity, unit_price, delivery_fee, total, order_events(status, at)";

type OrderRow = {
  id: string;
  created_at: string;
  status: OrderStatus;
  full_name: string;
  phone: string;
  email: string;
  governorate: string;
  city: string;
  address: string;
  note: string;
  quantity: number;
  unit_price: number;
  delivery_fee: number;
  total: number;
  order_events: { status: OrderStatus; at: string }[] | null;
};

function toOrder(r: OrderRow): AdminOrder {
  return {
    id: r.id,
    createdAt: r.created_at,
    status: r.status,
    customerId: r.phone,
    fullName: r.full_name,
    phone: r.phone,
    email: r.email,
    governorate: r.governorate,
    city: r.city,
    address: r.address,
    note: r.note,
    quantity: r.quantity,
    unitPrice: r.unit_price,
    deliveryFee: r.delivery_fee,
    total: r.total,
    history: [...(r.order_events ?? [])].sort((a, b) => a.at.localeCompare(b.at)),
  };
}

function fail(what: string, error: unknown): never {
  console.error(`[admin] ${what}`, error);
  throw new Error(`Couldn't ${what}`);
}

/** All orders (optionally since a date), newest first. Pages past Supabase's 1000-row limit. */
async function fetchOrders(db: Db, since?: number): Promise<AdminOrder[]> {
  const out: AdminOrder[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    let q = db.from("orders").select(ORDER_COLUMNS).order("created_at", { ascending: false });
    if (since !== undefined) q = q.gte("created_at", new Date(since).toISOString());
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) fail("load orders", error);
    out.push(...(data as unknown as OrderRow[]).map(toOrder));
    if (!data || data.length < PAGE) return out;
  }
}

const isRange = (r: unknown): r is Range => r === 7 || r === 30 || r === 90;
const isStatus = (s: unknown): s is OrderStatus => (STATUSES as readonly unknown[]).includes(s);
const whole = (n: unknown, max = 1_000_000) => (typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max ? n : null);
/** A price: at most one decimal. */
const tenths = (n: unknown, max: number) =>
  typeof n === "number" && n >= 0 && n <= max && Math.abs(n * 10 - Math.round(n * 10)) < 1e-6 ? Math.round(n * 10) / 10 : null;

// ─── Dashboard ──────────────────────────────────────────────────────

export async function getDashboard(range: Range): Promise<Dashboard> {
  if (!isRange(range)) throw new Error("Bad range");
  const db = await requireAdmin();

  const [orders, recent, waiting, product] = await Promise.all([
    fetchOrders(db, dayStart(Math.max(range * 2, 30) - 1)),
    db.from("orders").select(ORDER_COLUMNS).order("created_at", { ascending: false }).limit(6),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("product").select("stock, low_stock_at").eq("id", 1).single(),
  ]);
  if (recent.error) fail("load recent orders", recent.error);
  if (waiting.error) fail("count new orders", waiting.error);
  if (product.error) fail("load product", product.error);

  return buildDashboard(orders, range, {
    recent: (recent.data as unknown as OrderRow[]).map(toOrder),
    needsAction: waiting.count ?? 0,
    stock: product.data.stock,
    lowStockAt: product.data.low_stock_at,
  });
}

export async function getNewOrdersCount(): Promise<number> {
  const db = await requireAdmin();
  const { count, error } = await db.from("orders").select("id", { count: "exact", head: true }).eq("status", "new");
  if (error) fail("count new orders", error);
  return count ?? 0;
}

// ─── Orders ─────────────────────────────────────────────────────────

export async function getOrders(): Promise<AdminOrder[]> {
  return fetchOrders(await requireAdmin());
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<AdminOrder> {
  if (typeof id !== "string" || !isStatus(status)) throw new Error("Bad request");
  const db = await requireAdmin();
  const { data, error } = await db.from("orders").update({ status }).eq("id", id).select(ORDER_COLUMNS).single();
  if (error) fail("update the order", error);
  return toOrder(data as unknown as OrderRow);
}

// ─── Customers (grouped by phone number) ────────────────────────────

export async function getCustomers(): Promise<Customer[]> {
  const orders = await fetchOrders(await requireAdmin());
  const map = new Map<string, Customer>();
  // oldest first, so the latest order's name and address win
  for (const o of [...orders].reverse()) {
    const spent = o.status === "cancelled" ? 0 : o.total;
    const c = map.get(o.phone);
    if (c) {
      c.orders += 1;
      c.spent += spent;
      c.lastOrder = o.createdAt;
      c.fullName = o.fullName;
      c.governorate = o.governorate;
      if (o.email) c.email = o.email;
    } else {
      map.set(o.phone, {
        id: o.phone,
        fullName: o.fullName,
        phone: o.phone,
        email: o.email,
        governorate: o.governorate,
        orders: 1,
        spent,
        firstOrder: o.createdAt,
        lastOrder: o.createdAt,
      });
    }
  }
  return [...map.values()].sort((a, b) => b.lastOrder.localeCompare(a.lastOrder));
}

// ─── Product ────────────────────────────────────────────────────────

async function readProduct(db: Db): Promise<ProductInfo> {
  const [p, sold] = await Promise.all([
    db.from("product").select("name, sku, price, stock, low_stock_at, active").eq("id", 1).single(),
    db.from("orders").select("quantity").neq("status", "cancelled"),
  ]);
  if (p.error) fail("load product", p.error);
  if (sold.error) fail("load sales", sold.error);
  return {
    name: p.data.name,
    sku: p.data.sku,
    price: p.data.price,
    stock: p.data.stock,
    lowStockAt: p.data.low_stock_at,
    active: p.data.active,
    soldAllTime: sold.data.reduce((s, r) => s + r.quantity, 0),
  };
}

export async function getProduct(): Promise<ProductInfo> {
  return readProduct(await requireAdmin());
}

export async function saveProduct(patch: Partial<ProductInfo>): Promise<ProductInfo> {
  const db = await requireAdmin();
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) {
    const name = String(patch.name).trim();
    if (!name || name.length > 120) throw new Error("Bad name");
    update.name = name;
  }
  if (patch.price !== undefined) {
    const price = tenths(patch.price, 100_000);
    if (price === null) throw new Error("Bad price");
    update.price = price;
  }
  for (const [key, col, max] of [
    ["stock", "stock", 1_000_000],
    ["lowStockAt", "low_stock_at", 1_000_000],
  ] as const) {
    if (patch[key] === undefined) continue;
    const n = whole(patch[key], max);
    if (n === null) throw new Error(`Bad ${key}`);
    update[col] = n;
  }
  if (patch.active !== undefined) update.active = patch.active === true;

  const { error } = await db.from("product").update(update).eq("id", 1);
  if (error) fail("save the product", error);
  revalidatePath("/", "layout"); // the site shows the new price and availability
  return readProduct(db);
}

// ─── Settings ───────────────────────────────────────────────────────

type SettingsRow = {
  store_name: string;
  contact_email: string;
  contact_phone: string;
  delivery_fee: number;
  delivery_days: string;
  free_delivery_from: number | null;
  notify_new_orders: boolean;
  notify_low_stock: boolean;
};

const toSettings = (r: SettingsRow): StoreSettings => ({
  storeName: r.store_name,
  contactEmail: r.contact_email,
  contactPhone: r.contact_phone,
  deliveryFee: r.delivery_fee,
  deliveryDays: r.delivery_days,
  freeDeliveryFrom: r.free_delivery_from,
  notifyNewOrders: r.notify_new_orders,
  notifyLowStock: r.notify_low_stock,
});

const SETTINGS_COLUMNS = "store_name, contact_email, contact_phone, delivery_fee, delivery_days, free_delivery_from, notify_new_orders, notify_low_stock";

export async function getSettings(): Promise<StoreSettings> {
  const db = await requireAdmin();
  const { data, error } = await db.from("settings").select(SETTINGS_COLUMNS).eq("id", 1).single();
  if (error) fail("load settings", error);
  return toSettings(data);
}

export async function saveSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  const db = await requireAdmin();
  const text = (v: unknown, max: number) => {
    const s = String(v ?? "").trim();
    if (s.length > max) throw new Error("Too long");
    return s;
  };
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.storeName !== undefined) {
    const name = text(patch.storeName, 80);
    if (!name) throw new Error("Store name is required");
    update.store_name = name;
  }
  if (patch.contactEmail !== undefined) update.contact_email = text(patch.contactEmail, 200);
  if (patch.contactPhone !== undefined) update.contact_phone = text(patch.contactPhone, 40);
  if (patch.deliveryDays !== undefined) update.delivery_days = text(patch.deliveryDays, 20);
  if (patch.deliveryFee !== undefined) {
    const n = whole(patch.deliveryFee, 10_000);
    if (n === null) throw new Error("Bad delivery fee");
    update.delivery_fee = n;
  }
  if (patch.freeDeliveryFrom !== undefined) {
    const n = patch.freeDeliveryFrom === null ? null : whole(patch.freeDeliveryFrom);
    if (patch.freeDeliveryFrom !== null && n === null) throw new Error("Bad threshold");
    update.free_delivery_from = n;
  }
  if (patch.notifyNewOrders !== undefined) update.notify_new_orders = patch.notifyNewOrders === true;
  if (patch.notifyLowStock !== undefined) update.notify_low_stock = patch.notifyLowStock === true;

  const { data, error } = await db.from("settings").update(update).eq("id", 1).select(SETTINGS_COLUMNS).single();
  if (error) fail("save settings", error);
  revalidatePath("/", "layout"); // delivery fee shows on the site
  return toSettings(data);
}
