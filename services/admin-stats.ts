import "server-only";

import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS, LOW_STOCK_THRESHOLD } from "@/lib/constants";
import type { OrderStatus } from "@/lib/constants";
import type { Order, OrderItem, Product } from "@/types";

export interface DailySalesPoint {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** Human label (e.g. "6 Jul"). */
  label: string;
  revenue: number;
  orders: number;
}

export interface MonthlyRevenuePoint {
  /** e.g. "2026-07". */
  month: string;
  label: string;
  revenue: number;
}

export interface OrderStatusSlice {
  status: OrderStatus;
  label: string;
  value: number;
}

export interface TopSeller {
  productId: string;
  name: string;
  qty: number;
  revenue: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  stock: number;
  sku: string;
}

export interface DashboardStats {
  live: boolean;
  totalRevenue: number;
  orderCount: number;
  paidOrderCount: number;
  productCount: number;
  customerCount: number;
  lowStock: LowStockProduct[];
  topSellers: TopSeller[];
  dailySales: DailySalesPoint[];
  monthlyRevenue: MonthlyRevenuePoint[];
  orderStatusBreakdown: OrderStatusSlice[];
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function safeParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return (value as T) ?? fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function dayLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Build the trailing-N-days scaffold so the chart always renders a full axis. */
function emptyDailySeries(days: number): DailySalesPoint[] {
  const out: DailySalesPoint[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const iso = isoDay(d);
    out.push({ date: iso, label: dayLabel(iso), revenue: 0, orders: 0 });
  }
  return out;
}

function emptyMonthlySeries(months: number): MonthlyRevenuePoint[] {
  const out: MonthlyRevenuePoint[] = [];
  const today = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    const key = monthKey(d);
    out.push({ month: key, label: monthLabel(key), revenue: 0 });
  }
  return out;
}

/** Deterministic-ish fixture stats used when Appwrite is not configured. */
function fixtureStats(): DashboardStats {
  const daily = emptyDailySeries(30).map((p, i) => {
    const base = 3200 + Math.round(Math.sin(i / 3) * 1400 + i * 90);
    const revenue = Math.max(0, base);
    return { ...p, revenue, orders: Math.max(0, Math.round(revenue / 1600)) };
  });
  const monthly = emptyMonthlySeries(6).map((p, i) => ({
    ...p,
    revenue: 42000 + i * 9800,
  }));

  const totalRevenue = monthly.reduce((s, m) => s + m.revenue, 0);
  const orderCount = daily.reduce((s, d) => s + d.orders, 0) + 40;

  return {
    live: false,
    totalRevenue,
    orderCount,
    paidOrderCount: orderCount,
    productCount: 24,
    customerCount: 58,
    lowStock: [
      { id: "fx-1", name: "Sage Linen Kurta", stock: 4, sku: "TBH-KRT-014" },
      { id: "fx-2", name: "Terracotta Cotton Saree", stock: 7, sku: "TBH-SAR-021" },
      { id: "fx-3", name: "Ivory Handloom Dupatta", stock: 2, sku: "TBH-DUP-009" },
    ],
    topSellers: [
      { productId: "fx-1", name: "Sage Linen Kurta", qty: 63, revenue: 88200 },
      { productId: "fx-2", name: "Terracotta Cotton Saree", qty: 48, revenue: 115200 },
      { productId: "fx-3", name: "Ivory Handloom Dupatta", qty: 41, revenue: 40590 },
      { productId: "fx-4", name: "Indigo Block-Print Top", qty: 37, revenue: 46990 },
      { productId: "fx-5", name: "Mustard Straight Pants", qty: 29, revenue: 37700 },
    ],
    dailySales: daily,
    monthlyRevenue: monthly,
    orderStatusBreakdown: [
      { status: "delivered", label: STATUS_LABELS.delivered, value: 26 },
      { status: "shipped", label: STATUS_LABELS.shipped, value: 8 },
      { status: "confirmed", label: STATUS_LABELS.confirmed, value: 5 },
      { status: "pending", label: STATUS_LABELS.pending, value: 3 },
      { status: "cancelled", label: STATUS_LABELS.cancelled, value: 2 },
    ],
  };
}

type OrderDoc = Omit<Order, "items" | "address"> & { items: string; address: string };
type ProductDoc = Product;

/**
 * Compute dashboard statistics from Appwrite. Falls back to fixture numbers
 * when the server client is not configured so the CRM stays demoable offline.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  if (!appwriteServerEnabled) return fixtureStats();

  try {
    const { databases } = createAdminClient();

    const [orders, products, customers] = await Promise.all([
      listAll<OrderDoc>(COLLECTIONS.orders),
      listAll<ProductDoc>(COLLECTIONS.products),
      countDocuments(COLLECTIONS.users),
    ]);

    const dailyMap = new Map<string, DailySalesPoint>();
    for (const p of emptyDailySeries(30)) dailyMap.set(p.date, p);

    const monthlyMap = new Map<string, MonthlyRevenuePoint>();
    for (const p of emptyMonthlySeries(6)) monthlyMap.set(p.month, p);

    const statusCounts = new Map<OrderStatus, number>();
    const sellerMap = new Map<string, TopSeller>();

    let totalRevenue = 0;
    let paidOrderCount = 0;

    for (const order of orders) {
      const status = (order.status as OrderStatus) ?? "pending";
      statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);

      const paid = order.paymentStatus === "paid";
      if (!paid) continue;
      paidOrderCount += 1;
      totalRevenue += order.total ?? 0;

      const created = new Date(order.$createdAt);
      const dayKey = isoDay(created);
      const day = dailyMap.get(dayKey);
      if (day) {
        day.revenue += order.total ?? 0;
        day.orders += 1;
      }
      const mKey = monthKey(created);
      const month = monthlyMap.get(mKey);
      if (month) month.revenue += order.total ?? 0;

      const items = safeParse<OrderItem[]>(order.items, []);
      for (const item of items) {
        const existing = sellerMap.get(item.productId) ?? {
          productId: item.productId,
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        existing.qty += item.qty;
        existing.revenue += item.price * item.qty;
        sellerMap.set(item.productId, existing);
      }
    }

    const lowStock: LowStockProduct[] = products
      .filter((p) => typeof p.stock === "number" && p.stock < LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 8)
      .map((p) => ({ id: p.$id, name: p.name, stock: p.stock, sku: p.sku }));

    const topSellers = [...sellerMap.values()]
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const orderStatusBreakdown: OrderStatusSlice[] = [...statusCounts.entries()]
      .map(([status, value]) => ({ status, label: STATUS_LABELS[status], value }))
      .sort((a, b) => b.value - a.value);

    return {
      live: true,
      totalRevenue,
      orderCount: orders.length,
      paidOrderCount,
      productCount: products.length,
      customerCount: customers,
      lowStock,
      topSellers,
      dailySales: [...dailyMap.values()],
      monthlyRevenue: [...monthlyMap.values()],
      orderStatusBreakdown,
    };
  } catch (err) {
    console.error("[admin-stats] getDashboardStats failed:", err);
    return fixtureStats();
  }
}

/** Page through a collection (Appwrite caps listDocuments at 100 rows). */
async function listAll<T>(collectionId: string): Promise<T[]> {
  const { databases } = createAdminClient();
  const out: T[] = [];
  let cursor: string | undefined;
  // Cap at 20 pages (2000 docs) to bound dashboard latency.
  for (let page = 0; page < 20; page++) {
    const queries = [Query.limit(100), Query.orderDesc("$createdAt")];
    if (cursor) queries.push(Query.cursorAfter(cursor));
    const res = await databases.listDocuments(DB_ID, collectionId, queries);
    out.push(...(res.documents as unknown as T[]));
    if (res.documents.length < 100) break;
    cursor = res.documents[res.documents.length - 1].$id;
  }
  return out;
}

async function countDocuments(collectionId: string): Promise<number> {
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, collectionId, [Query.limit(1)]);
    return res.total;
  } catch {
    return 0;
  }
}
