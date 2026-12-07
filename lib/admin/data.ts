// Backoffice data layer.
//
// Right now it serves realistic demo data generated in the browser, with a small
// delay so loading states behave like real network calls. Edits (status changes,
// stock, settings) live in memory for the session.
//
// TODO(supabase): keep these function names and return types, and swap each body
// for a Supabase query. Nothing in the UI should need to change.

import { GOVERNORATES, GOVERNORATE_BY_ID } from "../governorates";
import { site } from "../site";

export const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof STATUSES)[number];

export type AdminOrder = {
  id: string;
  createdAt: string; // ISO
  status: OrderStatus;
  customerId: string;
  fullName: string;
  phone: string;
  email: string;
  governorate: string;
  city: string;
  address: string;
  note: string;
  quantity: number;
  unitPrice: number;
  deliveryFee: number;
  total: number;
  history: { status: OrderStatus; at: string }[];
};

export type Customer = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  governorate: string;
  orders: number;
  spent: number;
  firstOrder: string;
  lastOrder: string;
};

export type ProductInfo = {
  name: string;
  sku: string;
  price: number;
  stock: number;
  lowStockAt: number;
  active: boolean;
  soldAllTime: number;
};

export type StoreSettings = {
  storeName: string;
  contactEmail: string;
  contactPhone: string;
  deliveryFee: number;
  deliveryDays: string;
  freeDeliveryFrom: number | null;
  notifyNewOrders: boolean;
  notifyLowStock: boolean;
};

// ─── Demo data ──────────────────────────────────────────────────────

// Small seeded random generator: the same demo data on every load.
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Amira", "Mohamed", "Yassine", "Salma", "Ahmed", "Nour", "Skander", "Ines", "Aziz", "Meriem", "Khalil", "Rania", "Hamza", "Sarra", "Oussama", "Mariem", "Firas", "Emna", "Walid", "Asma", "Bilel", "Chaima", "Karim", "Hela", "Anis", "Olfa", "Mehdi", "Rim", "Fares", "Yosra"];
const LAST = ["Ben Salah", "Trabelsi", "Gharbi", "Jaziri", "Mejri", "Ayari", "Hammami", "Chaabane", "Khelifi", "Dridi", "Saidi", "Masmoudi", "Baccouche", "Zouari", "Ferchichi", "Ben Amor", "Karoui", "Sassi", "Riahi", "Chebbi"];
const STREETS = ["Rue de la Liberté", "Avenue Habib Bourguiba", "Rue Ibn Khaldoun", "Rue des Jasmins", "Avenue de la République", "Rue de Marseille", "Rue Farhat Hached", "Avenue Hédi Chaker", "Rue Mongi Slim", "Rue de Palestine"];
const NOTES = ["", "", "", "", "Call before coming please", "Near the pharmacy", "After 5pm", "Gift, please don't show the price", "2nd floor, door on the left", ""];

// Big cities order more: weight governorates roughly by population.
const GOV_WEIGHT: Record<string, number> = { tunis: 14, ariana: 8, "ben-arous": 8, sfax: 10, sousse: 9, nabeul: 7, monastir: 5, bizerte: 5, manouba: 4, kairouan: 4, mahdia: 3, gabes: 3, medenine: 3 };

const DAY = 86_400_000;
const HISTORY_DAYS = 120;

function pick<T>(rand: () => number, list: readonly T[]): T {
  return list[Math.floor(rand() * list.length)];
}

function weightedGov(rand: () => number): string {
  const total = GOVERNORATES.reduce((s, g) => s + (GOV_WEIGHT[g.id] ?? 1.5), 0);
  let r = rand() * total;
  for (const g of GOVERNORATES) {
    r -= GOV_WEIGHT[g.id] ?? 1.5;
    if (r <= 0) return g.id;
  }
  return "tunis";
}

function generate(): AdminOrder[] {
  const rand = seeded(20261207);
  const now = Date.now();

  // A pool of customers, some of whom come back for more.
  const customers = Array.from({ length: 260 }, (_, i) => {
    const first = pick(rand, FIRST);
    const last = pick(rand, LAST);
    const gov = weightedGov(rand);
    return {
      id: `c-${i + 1}`,
      fullName: `${first} ${last}`,
      phone: `${pick(rand, ["2", "5", "9", "4"])}${String(Math.floor(rand() * 1e7)).padStart(7, "0")}`,
      email: rand() < 0.55 ? `${first}.${last.replace(/\s/g, "")}${Math.floor(rand() * 90 + 10)}@gmail.com`.toLowerCase() : "",
      governorate: gov,
      city: GOVERNORATE_BY_ID[gov].en,
      address: `${Math.floor(rand() * 120) + 1} ${pick(rand, STREETS)}`,
    };
  });

  const orders: AdminOrder[] = [];
  let seq = 1040;
  for (let d = HISTORY_DAYS; d >= 0; d--) {
    // Growth since launch, a weekend bump, and some noise.
    const day = new Date(now - d * DAY);
    const weekend = day.getDay() === 5 || day.getDay() === 6 ? 1.35 : 1;
    const base = (2 + (HISTORY_DAYS - d) * 0.06) * weekend;
    const count = Math.max(0, Math.round(base + (rand() - 0.5) * 4));

    for (let k = 0; k < count; k++) {
      // Returning customers come from the early part of the pool.
      const c = rand() < 0.18 ? customers[Math.floor(rand() * 40)] : pick(rand, customers);
      const created = new Date(day.getTime() - Math.floor(rand() * 14 * 3600_000));
      if (created.getTime() > now) continue;
      const age = (now - created.getTime()) / DAY;
      const r = rand();
      const quantity = r < 0.72 ? 1 : r < 0.93 ? 2 : 3;

      let status: OrderStatus;
      if (age < 0.6) status = "new";
      else if (age < 1.5) status = rand() < 0.5 ? "new" : "confirmed";
      else if (age < 4) status = rand() < 0.85 ? "shipped" : "confirmed";
      else status = rand() < 0.9 ? "delivered" : "cancelled";

      const flow: OrderStatus[] = status === "cancelled" ? ["new", "cancelled"] : STATUSES.slice(0, STATUSES.indexOf(status) + 1);
      const history = flow.map((s, i) => ({ status: s, at: new Date(created.getTime() + i * (0.6 + rand()) * DAY * 0.9).toISOString() }));

      orders.push({
        id: `WH-${(seq++).toString(36).toUpperCase().padStart(5, "0")}`,
        createdAt: created.toISOString(),
        status,
        customerId: c.id,
        fullName: c.fullName,
        phone: c.phone,
        email: c.email,
        governorate: c.governorate,
        city: c.city,
        address: c.address,
        note: pick(rand, NOTES),
        quantity,
        unitPrice: site.unitPrice,
        deliveryFee: site.deliveryFee,
        total: quantity * site.unitPrice + site.deliveryFee,
        history,
      });
    }
  }
  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// In-memory store, created on first use (in the browser, so dates are "now").
let store: { orders: AdminOrder[]; product: ProductInfo; settings: StoreSettings } | null = null;

function db() {
  if (!store) {
    const orders = generate();
    const sold = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.quantity, 0);
    store = {
      orders,
      product: { name: "Winha — the quick-eye card game", sku: "WINHA-001", price: site.unitPrice, stock: 64, lowStockAt: 80, active: true, soldAllTime: sold },
      settings: {
        storeName: "Winha",
        contactEmail: site.email,
        contactPhone: "+216 71 000 000",
        deliveryFee: site.deliveryFee,
        deliveryDays: "2–4",
        freeDeliveryFrom: null,
        notifyNewOrders: true,
        notifyLowStock: true,
      },
    };
  }
  return store;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Lets the shell (sidebar badge) react when orders change.
const listeners = new Set<() => void>();
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const emit = () => listeners.forEach((fn) => fn());
let firstLoad = true;
// The first request feels like a cold start; later ones are quicker.
async function latency() {
  await wait(firstLoad ? 900 : 450 + Math.random() * 250);
  firstLoad = false;
}

// ─── Queries ────────────────────────────────────────────────────────

export type Range = 7 | 30 | 90;

export type Dashboard = {
  range: Range;
  kpis: {
    revenue: { value: number; delta: number; spark: number[] };
    orders: { value: number; delta: number; spark: number[] };
    gamesSold: { value: number; delta: number; spark: number[] };
    deliveryRate: { value: number; delta: number; spark: number[] };
  };
  series: { date: string; revenue: number; orders: number }[];
  statusCounts: Record<OrderStatus, number>;
  topGovernorates: { id: string; orders: number }[];
  recent: AdminOrder[];
  needsAction: number;
  stock: { stock: number; lowStockAt: number; daysLeft: number | null; restock: number };
};

function pct(curr: number, prev: number) {
  if (prev === 0) return curr > 0 ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 1000) / 10;
}

export async function getDashboard(range: Range): Promise<Dashboard> {
  await latency();
  const { orders, product } = db();
  const now = Date.now();
  const startOf = (daysAgo: number) => {
    const d = new Date(now - daysAgo * DAY);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const curStart = startOf(range - 1);
  const prevStart = startOf(range * 2 - 1);
  const inCur = orders.filter((o) => +new Date(o.createdAt) >= curStart);
  const inPrev = orders.filter((o) => +new Date(o.createdAt) >= prevStart && +new Date(o.createdAt) < curStart);

  const live = (list: AdminOrder[]) => list.filter((o) => o.status !== "cancelled");
  const revenue = (list: AdminOrder[]) => live(list).reduce((s, o) => s + o.total, 0);
  const games = (list: AdminOrder[]) => live(list).reduce((s, o) => s + o.quantity, 0);
  const rate = (list: AdminOrder[]) => {
    const done = list.filter((o) => o.status === "delivered" || o.status === "cancelled");
    return done.length ? Math.round((done.filter((o) => o.status === "delivered").length / done.length) * 1000) / 10 : 0;
  };

  // One point per day for the chart.
  const series = Array.from({ length: range }, (_, i) => {
    const start = startOf(range - 1 - i);
    const end = start + DAY;
    const day = orders.filter((o) => {
      const t = +new Date(o.createdAt);
      return t >= start && t < end;
    });
    return { date: new Date(start).toISOString(), revenue: revenue(day), orders: day.length };
  });

  // Sparklines: same metric over the range, in up to 12 buckets.
  const buckets = Math.min(12, range);
  const spark = (fn: (list: AdminOrder[]) => number) =>
    Array.from({ length: buckets }, (_, i) => {
      const size = range / buckets;
      const from = startOf(range - 1 - Math.floor(i * size));
      const to = i === buckets - 1 ? now + 1 : startOf(range - 1 - Math.floor((i + 1) * size));
      return fn(orders.filter((o) => +new Date(o.createdAt) >= from && +new Date(o.createdAt) < to));
    });

  const statusCounts = Object.fromEntries(STATUSES.map((s) => [s, inCur.filter((o) => o.status === s).length])) as Record<OrderStatus, number>;

  const byGov = new Map<string, number>();
  for (const o of inCur) byGov.set(o.governorate, (byGov.get(o.governorate) ?? 0) + 1);
  const topGovernorates = [...byGov.entries()]
    .map(([id, n]) => ({ id, orders: n }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 6);

  // How long current stock lasts at the last 30 days' pace.
  const last30 = games(orders.filter((o) => +new Date(o.createdAt) >= startOf(29)));
  const perDay = last30 / 30;

  return {
    range,
    kpis: {
      revenue: { value: revenue(inCur), delta: pct(revenue(inCur), revenue(inPrev)), spark: spark(revenue) },
      orders: { value: inCur.length, delta: pct(inCur.length, inPrev.length), spark: spark((l) => l.length) },
      gamesSold: { value: games(inCur), delta: pct(games(inCur), games(inPrev)), spark: spark(games) },
      deliveryRate: { value: rate(inCur), delta: Math.round((rate(inCur) - rate(inPrev)) * 10) / 10, spark: spark(rate) },
    },
    series,
    statusCounts,
    topGovernorates,
    recent: orders.slice(0, 6),
    needsAction: orders.filter((o) => o.status === "new").length,
    stock: { stock: product.stock, lowStockAt: product.lowStockAt, daysLeft: perDay > 0 ? Math.floor(product.stock / perDay) : null, restock: Math.max(0, Math.ceil(perDay * 30 - product.stock)) },
  };
}

export async function getOrders(): Promise<AdminOrder[]> {
  await latency();
  return db().orders.map((o) => ({ ...o }));
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<AdminOrder> {
  await wait(350);
  const order = db().orders.find((o) => o.id === id);
  if (!order) throw new Error("Order not found");
  if (order.status !== status) {
    order.status = status;
    order.history = [...order.history, { status, at: new Date().toISOString() }];
  }
  emit();
  return { ...order };
}

export async function getCustomers(): Promise<Customer[]> {
  await latency();
  const map = new Map<string, Customer>();
  for (const o of [...db().orders].reverse()) {
    const c = map.get(o.customerId);
    const spent = o.status === "cancelled" ? 0 : o.total;
    if (c) {
      c.orders += 1;
      c.spent += spent;
      c.lastOrder = o.createdAt;
    } else {
      map.set(o.customerId, {
        id: o.customerId,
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

export async function getProduct(): Promise<ProductInfo> {
  await latency();
  return { ...db().product };
}

export async function saveProduct(patch: Partial<ProductInfo>): Promise<ProductInfo> {
  await wait(600);
  Object.assign(db().product, patch);
  return { ...db().product };
}

export async function getSettings(): Promise<StoreSettings> {
  await latency();
  return { ...db().settings };
}

export async function saveSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  await wait(600);
  Object.assign(db().settings, patch);
  return { ...db().settings };
}

/** Count of orders waiting for a first call, for the sidebar badge. */
export function newOrdersCount(): number {
  return db().orders.filter((o) => o.status === "new").length;
}
