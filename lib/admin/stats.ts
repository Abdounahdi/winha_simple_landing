// Dashboard numbers, computed from a list of orders.
// Days are counted in Tunisia's time (UTC+1, no daylight saving), wherever the server runs.

import { STATUSES, type AdminOrder, type Dashboard, type OrderStatus, type Range } from "./types";

const DAY = 86_400_000;
const TZ_OFFSET = 3_600_000; // Africa/Tunis

/** Start of the Tunisian day `daysAgo` days before now, as a UTC timestamp. */
export function dayStart(daysAgo: number, now = Date.now()) {
  const local = now + TZ_OFFSET;
  return Math.floor(local / DAY) * DAY - daysAgo * DAY - TZ_OFFSET;
}

function pct(curr: number, prev: number) {
  if (prev === 0) return curr > 0 ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 1000) / 10;
}

export function buildDashboard(
  orders: AdminOrder[], // at least the last max(range * 2, 30) days, newest first
  range: Range,
  extra: { recent: AdminOrder[]; needsAction: number; stock: number; lowStockAt: number },
): Dashboard {
  const now = Date.now();
  const at = (o: AdminOrder) => +new Date(o.createdAt);
  const curStart = dayStart(range - 1, now);
  const prevStart = dayStart(range * 2 - 1, now);
  const inCur = orders.filter((o) => at(o) >= curStart);
  const inPrev = orders.filter((o) => at(o) >= prevStart && at(o) < curStart);

  const live = (list: AdminOrder[]) => list.filter((o) => o.status !== "cancelled");
  const revenue = (list: AdminOrder[]) => live(list).reduce((s, o) => s + o.total, 0);
  const games = (list: AdminOrder[]) => live(list).reduce((s, o) => s + o.quantity, 0);
  const rate = (list: AdminOrder[]) => {
    const done = list.filter((o) => o.status === "delivered" || o.status === "cancelled");
    return done.length ? Math.round((done.filter((o) => o.status === "delivered").length / done.length) * 1000) / 10 : 0;
  };
  const between = (from: number, to: number) => orders.filter((o) => at(o) >= from && at(o) < to);

  // One point per day for the chart.
  const series = Array.from({ length: range }, (_, i) => {
    const start = dayStart(range - 1 - i, now);
    const day = between(start, start + DAY);
    return { date: new Date(start + TZ_OFFSET).toISOString(), revenue: revenue(day), orders: day.length };
  });

  // Sparklines: same metric over the range, in up to 12 buckets.
  const buckets = Math.min(12, range);
  const spark = (fn: (list: AdminOrder[]) => number) =>
    Array.from({ length: buckets }, (_, i) => {
      const size = range / buckets;
      const from = dayStart(range - 1 - Math.floor(i * size), now);
      const to = i === buckets - 1 ? now + 1 : dayStart(range - 1 - Math.floor((i + 1) * size), now);
      return fn(between(from, to));
    });

  const statusCounts = Object.fromEntries(STATUSES.map((s) => [s, inCur.filter((o) => o.status === s).length])) as Record<OrderStatus, number>;

  const byGov = new Map<string, number>();
  for (const o of inCur) byGov.set(o.governorate, (byGov.get(o.governorate) ?? 0) + 1);
  const topGovernorates = [...byGov.entries()]
    .map(([id, n]) => ({ id, orders: n }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 6);

  // How long current stock lasts at the last 30 days' pace.
  const perDay = games(orders.filter((o) => at(o) >= dayStart(29, now))) / 30;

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
    recent: extra.recent,
    needsAction: extra.needsAction,
    stock: {
      stock: extra.stock,
      lowStockAt: extra.lowStockAt,
      daysLeft: perDay > 0 ? Math.floor(extra.stock / perDay) : null,
      restock: Math.max(0, Math.ceil(perDay * 30 - extra.stock)),
    },
  };
}
