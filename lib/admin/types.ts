// Backoffice data shapes, shared by the server actions and the UI.

export const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof STATUSES)[number];

export type AdminOrder = {
  id: string;
  createdAt: string; // ISO
  status: OrderStatus;
  customerId: string; // customers are grouped by phone number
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

/** Site texts edited in the backoffice, per language: { key: text }. Unedited texts aren't listed. */
export type TextEdits = Record<"en" | "fr" | "ar", Record<string, string>>;
/** One change to save: a new text, or null to go back to the default. */
export type TextChange = { lang: "en" | "fr" | "ar"; key: string; value: string | null };
