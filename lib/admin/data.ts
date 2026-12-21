import "server-only";

import { getAdminSession } from "@/lib/admin/session";
import { dbConnect } from "@/lib/mongodb";
import { isDev, mongoEnabled } from "@/lib/env";
import { ProductModel, CategoryModel, OrderModel, UserModel, toDTO, toDTOs } from "@/models";
import { categoryFixtures } from "@/lib/data/fixtures";
import {
  getDevAllOrders,
  getDevCategories,
  getDevCustomers,
  getDevOrderById,
  getDevProductById,
  getDevProducts,
} from "@/lib/dev-store";
import type { Category, Order, Product, UserProfile } from "@/types";

/** Built-in categories, used when the DB has none so the admin forms are usable. */
const fallbackCategories = (): Category[] =>
  [...categoryFixtures].sort((a, b) => a.order - b.order);

/** Guard used by admin server components - throws if not authenticated. */
async function assertAdmin(): Promise<void> {
  const session = await getAdminSession();
  if (!session) throw new Error("Unauthorized");
}

/** All products for the admin table. Returns [] when the DB is unavailable. */
export async function adminListProducts(): Promise<Product[]> {
  await assertAdmin();
  if (!mongoEnabled && isDev) {
    return getDevProducts({ includeAllStatuses: true });
  }
  try {
    await dbConnect();
    const docs = await ProductModel.find().sort({ createdAt: -1 }).limit(200).lean();
    return toDTOs<Product>(docs);
  } catch {
    return [];
  }
}

/** Single product for the edit form, or null. */
export async function adminGetProduct(id: string): Promise<Product | null> {
  await assertAdmin();
  if (!mongoEnabled && isDev) {
    return getDevProductById(id);
  }
  try {
    await dbConnect();
    const doc = await ProductModel.findById(id).lean();
    return toDTO<Product>(doc);
  } catch {
    return null;
  }
}

/**
 * Categories for the product-form select. Falls back to dev-store or built-in
 * fixtures when Mongo is disabled.
 */
export async function adminListCategories(): Promise<Category[]> {
  await assertAdmin();
  if (!mongoEnabled) {
    if (isDev) {
      const devCats = await getDevCategories();
      if (devCats.length > 0) return devCats;
    }
    return fallbackCategories();
  }
  try {
    await dbConnect();
    const docs = await CategoryModel.find().sort({ order: 1 }).limit(100).lean();
    const categories = toDTOs<Category>(docs);
    return categories.length > 0 ? categories : fallbackCategories();
  } catch {
    return fallbackCategories();
  }
}

/** All orders, with items/address as native embedded objects. */
export async function adminListOrders(): Promise<Order[]> {
  await assertAdmin();
  if (!mongoEnabled && isDev) {
    return getDevAllOrders();
  }
  try {
    await dbConnect();
    const docs = await OrderModel.find().sort({ createdAt: -1 }).limit(200).lean();
    return toDTOs<Order>(docs);
  } catch {
    return [];
  }
}

/** Single order, or null. */
export async function adminGetOrder(id: string): Promise<Order | null> {
  await assertAdmin();
  if (!mongoEnabled && isDev) {
    return getDevOrderById(id);
  }
  try {
    await dbConnect();
    const doc = await OrderModel.findById(id).lean();
    return toDTO<Order>(doc);
  } catch {
    return null;
  }
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  orderCount: number;
  totalSpend: number;
}

/** Customers with order count and paid-order spend aggregated per user. */
export async function adminListCustomers(): Promise<AdminCustomer[]> {
  await assertAdmin();
  if (!mongoEnabled && isDev) {
    return getDevCustomers();
  }
  try {
    await dbConnect();

    const spendByUser = new Map<string, { count: number; spend: number }>();
    const paidOrders = toDTOs<Order>(
      await OrderModel.find({ paymentStatus: "paid" }).select("userId total").lean(),
    );
    for (const order of paidOrders) {
      if (!order.userId) continue;
      const agg = spendByUser.get(order.userId) ?? { count: 0, spend: 0 };
      agg.count += 1;
      agg.spend += order.total ?? 0;
      spendByUser.set(order.userId, agg);
    }

    const users = toDTOs<UserProfile>(
      await UserModel.find().sort({ createdAt: -1 }).limit(200).lean(),
    );
    return users.map((u) => {
      const agg = spendByUser.get(u.$id) ?? { count: 0, spend: 0 };
      return {
        id: u.$id,
        name: u.name || "",
        email: u.email || "",
        createdAt: u.$createdAt,
        orderCount: agg.count,
        totalSpend: agg.spend,
      };
    });
  } catch {
    return [];
  }
}
