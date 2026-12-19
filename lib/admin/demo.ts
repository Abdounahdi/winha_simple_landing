// Demo data for previewing the backoffice: about four months of realistic orders,
// generated in the browser. Same functions as the real data layer, but nothing
// is ever sent to Supabase; edits only live until the page is reloaded.

import { GOVERNORATES, GOVERNORATE_BY_ID } from "../governorates";
import { buildDashboard, dayStart } from "./stats";
import type { AdminOrder, Customer, Dashboard, OrderStatus, ProductInfo, Range, StoreSettings, TextChange, TextEdits } from "./types";
import { STATUSES } from "./types";

const DEMO_PRICE = 49;
const DEMO_FEE = 7;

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
        unitPrice: DEMO_PRICE,
        deliveryFee: DEMO_FEE,
        total: quantity * DEMO_PRICE + DEMO_FEE,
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
      product: { name: "Winha — the quick-eye card game", sku: "WINHA-001", price: DEMO_PRICE, stock: 64, lowStockAt: 80, active: true, soldAllTime: sold },
      settings: {
        storeName: "Winha",
        contactEmail: "hello@winha.tn",
        contactPhone: "+216 71 000 000",
        deliveryFee: DEMO_FEE,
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
let firstLoad = true;
// Feels like a real network call, so the loading states show.
async function latency() {
  await wait(firstLoad ? 700 : 350 + Math.random() * 250);
  firstLoad = false;
}
const copy = (o: AdminOrder): AdminOrder => ({ ...o, history: [...o.history] });

export async function getDashboard(range: Range): Promise<Dashboard> {
  await latency();
  const { orders, product } = db();
  const since = dayStart(Math.max(range * 2, 30) - 1);
  return buildDashboard(
    orders.filter((o) => +new Date(o.createdAt) >= since),
    range,
    { recent: orders.slice(0, 6).map(copy), needsAction: orders.filter((o) => o.status === "new").length, stock: product.stock, lowStockAt: product.lowStockAt },
  );
}

export async function getNewOrdersCount(): Promise<number> {
  return db().orders.filter((o) => o.status === "new").length;
}

export async function getOrders(): Promise<AdminOrder[]> {
  await latency();
  return db().orders.map(copy);
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<AdminOrder> {
  await wait(350);
  const order = db().orders.find((o) => o.id === id);
  if (!order) throw new Error("Order not found");
  if (order.status !== status) {
    if (order.status === "cancelled" || order.status === "delivered") throw new Error("Order is closed");
    order.status = status;
    order.history = [...order.history, { status, at: new Date().toISOString() }];
    if (status === "cancelled") db().product.stock += order.quantity;
  }
  return copy(order);
}

export async function getCustomers(): Promise<Customer[]> {
  await latency();
  const map = new Map<string, Customer>();
  for (const o of [...db().orders].reverse()) {
    const spent = o.status === "cancelled" ? 0 : o.total;
    const c = map.get(o.phone);
    if (c) {
      c.orders += 1;
      c.spent += spent;
      c.lastOrder = o.createdAt;
    } else {
      map.set(o.phone, { id: o.phone, fullName: o.fullName, phone: o.phone, email: o.email, governorate: o.governorate, orders: 1, spent, firstOrder: o.createdAt, lastOrder: o.createdAt });
    }
  }
  return [...map.values()].sort((a, b) => b.lastOrder.localeCompare(a.lastOrder));
}

export async function getProduct(): Promise<ProductInfo> {
  await latency();
  return { ...db().product };
}

export async function saveProduct(patch: Partial<ProductInfo>): Promise<ProductInfo> {
  await wait(500);
  Object.assign(db().product, patch);
  return { ...db().product };
}

export async function getSettings(): Promise<StoreSettings> {
  await latency();
  return { ...db().settings };
}

export async function saveSettings(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  await wait(500);
  Object.assign(db().settings, patch);
  return { ...db().settings };
}

// Site texts: demo edits stay in this tab and never reach the site.
const texts: TextEdits = { en: {}, fr: {}, ar: {} };
const copyTexts = (): TextEdits => ({ en: { ...texts.en }, fr: { ...texts.fr }, ar: { ...texts.ar } });

export async function getTextEdits(): Promise<TextEdits> {
  await latency();
  return copyTexts();
}

/** Here a change equal to the default is sent as null by the UI, so null is the only reset. */
export async function saveTextEdits(changes: TextChange[]): Promise<TextEdits> {
  await wait(500);
  for (const c of changes) {
    if (c.value === null) delete texts[c.lang][c.key];
    else texts[c.lang][c.key] = c.value;
  }
  return copyTexts();
}
