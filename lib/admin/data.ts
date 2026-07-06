import "server-only";

import { getAdminSession } from "@/lib/admin/session";
import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { COLLECTIONS } from "@/lib/constants";
import type { Category, Order, OrderItem, Product } from "@/types";

/** Guard used by admin server components — throws if not authenticated. */
async function assertAdmin(): Promise<void> {
  const session = await getAdminSession();
  if (!session) throw new Error("Unauthorized");
}

function safeParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return (value as T) ?? fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/** All products for the admin table. Returns [] when Appwrite is unavailable. */
export async function adminListProducts(): Promise<Product[]> {
  await assertAdmin();
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.products, [
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]);
    return res.documents as unknown as Product[];
  } catch {
    return [];
  }
}

/** Single product for the edit form, or null. */
export async function adminGetProduct(id: string): Promise<Product | null> {
  await assertAdmin();
  try {
    const { databases } = createAdminClient();
    const doc = await databases.getDocument(DB_ID, COLLECTIONS.products, id);
    return doc as unknown as Product;
  } catch {
    return null;
  }
}

/** Categories for the product-form select. */
export async function adminListCategories(): Promise<Category[]> {
  await assertAdmin();
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.categories, [
      Query.orderAsc("order"),
      Query.limit(100),
    ]);
    return res.documents as unknown as Category[];
  } catch {
    return [];
  }
}

/** All orders, hydrated (items/address parsed from JSON strings). */
export async function adminListOrders(): Promise<Order[]> {
  await assertAdmin();
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.orders, [
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]);
    return res.documents.map(hydrateOrder);
  } catch {
    return [];
  }
}

/** Single order, hydrated, or null. */
export async function adminGetOrder(id: string): Promise<Order | null> {
  await assertAdmin();
  try {
    const { databases } = createAdminClient();
    const doc = await databases.getDocument(DB_ID, COLLECTIONS.orders, id);
    return hydrateOrder(doc);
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
  try {
    const { users, databases } = createAdminClient();

    const spendByUser = new Map<string, { count: number; spend: number }>();
    let cursor: string | undefined;
    for (;;) {
      const queries = [Query.limit(100), Query.orderDesc("$createdAt")];
      if (cursor) queries.push(Query.cursorAfter(cursor));
      const page = await databases.listDocuments(DB_ID, COLLECTIONS.orders, queries);
      for (const doc of page.documents) {
        const order = doc as unknown as {
          userId?: string;
          total?: number;
          paymentStatus?: string;
        };
        if (!order.userId || order.paymentStatus !== "paid") continue;
        const agg = spendByUser.get(order.userId) ?? { count: 0, spend: 0 };
        agg.count += 1;
        agg.spend += order.total ?? 0;
        spendByUser.set(order.userId, agg);
      }
      if (page.documents.length < 100) break;
      cursor = page.documents[page.documents.length - 1].$id;
    }

    const list = await users.list([Query.limit(200), Query.orderDesc("$createdAt")]);
    return list.users.map((u) => {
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

function hydrateOrder(doc: unknown): Order {
  const raw = doc as Record<string, unknown>;
  return {
    ...(raw as unknown as Order),
    items: safeParse<OrderItem[]>(raw.items, []),
    address: safeParse(raw.address, {} as Order["address"]),
  };
}
