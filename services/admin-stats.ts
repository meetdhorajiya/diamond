import "server-only";

import { dbConnect } from "@/lib/mongodb";
import { OrderModel, ProductModel, UserModel, toDTOs } from "@/models";
import { mongoEnabled } from "@/lib/env";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import type { OrderStatus } from "@/lib/constants";
import type { Order, Product } from "@/types";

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

/** Empty stats used when MongoDB is not configured. */
function fixtureStats(): DashboardStats {
  return {
    live: false,
    totalRevenue: 0,
    orderCount: 0,
    paidOrderCount: 0,
    productCount: 0,
    customerCount: 0,
    lowStock: [],
    topSellers: [],
    dailySales: emptyDailySeries(30),
    monthlyRevenue: emptyMonthlySeries(6),
    orderStatusBreakdown: [],
  };
}

/**
 * Compute dashboard statistics from MongoDB. Falls back to fixture numbers
 * when the database is not configured so the CRM stays demoable offline.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  if (!mongoEnabled) return fixtureStats();

  try {
    await dbConnect();
    const [orderDocs, productDocs, customers] = await Promise.all([
      OrderModel.find().sort({ createdAt: -1 }).limit(2000).lean(),
      ProductModel.find().sort({ createdAt: -1 }).limit(2000).lean(),
      UserModel.countDocuments(),
    ]);
    const orders = toDTOs<Order>(orderDocs);
    const products = toDTOs<Product>(productDocs);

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

      for (const item of order.items) {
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
