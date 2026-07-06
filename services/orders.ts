import "server-only";

import { createAdminClient, DB_ID, ID, Query, Permission, Role } from "@/lib/appwrite/server";
import { COLLECTIONS } from "@/lib/constants";
import { effectivePrice } from "@/lib/utils";
import type { AddressInput, CreateOrderInput } from "@/lib/validations";
import type { Order, OrderItem, Product } from "@/types";

const SHIPPING = 0; // free shipping on prepaid orders (see shipping policy)

function orderNo(seed: number): string {
  return `TBH-${seed.toString(36).toUpperCase()}-${Math.floor(seed % 9000 + 1000)}`;
}

/**
 * Create a pending order from authoritative product data (never trust
 * client-sent prices). Returns the order id and the amount to charge in paise.
 */
export async function createPendingOrder(
  userId: string,
  input: CreateOrderInput,
): Promise<{ orderId: string; orderNo: string; amountPaise: number; total: number }> {
  const { databases } = createAdminClient();

  const items: OrderItem[] = [];
  for (const line of input.items) {
    const product = (await databases.getDocument(
      DB_ID,
      COLLECTIONS.products,
      line.productId,
    )) as unknown as Product;
    if (product.status !== "active" || product.stock < line.qty) {
      throw new Error(`"${product.name}" is out of stock`);
    }
    items.push({
      productId: product.$id,
      name: product.name,
      image: product.images?.[0],
      slug: product.slug,
      size: line.size,
      color: line.color,
      qty: line.qty,
      price: effectivePrice(product.price, product.discountPrice),
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const total = subtotal + SHIPPING;
  const no = orderNo(Date.now());

  const doc = await databases.createDocument(
    DB_ID,
    COLLECTIONS.orders,
    ID.unique(),
    {
      userId,
      orderNo: no,
      items: JSON.stringify(items),
      address: JSON.stringify(sanitizeAddress(input.address)),
      subtotal,
      shipping: SHIPPING,
      total,
      status: "pending",
      paymentStatus: "created",
    },
    [Permission.read(Role.user(userId))],
  );

  return { orderId: doc.$id, orderNo: no, amountPaise: Math.round(total * 100), total };
}

/** After signature verification: mark paid, confirm, and decrement stock. */
export async function markOrderPaid(orderId: string, razorpayPaymentId: string): Promise<void> {
  const { databases } = createAdminClient();
  const order = (await databases.getDocument(
    DB_ID,
    COLLECTIONS.orders,
    orderId,
  )) as unknown as Order & { items: string };

  if (order.paymentStatus === "paid") return; // idempotent

  await databases.updateDocument(DB_ID, COLLECTIONS.orders, orderId, {
    paymentStatus: "paid",
    status: "confirmed",
    razorpayPaymentId,
  });

  const items: OrderItem[] = safeParse(order.items);
  for (const item of items) {
    try {
      const product = (await databases.getDocument(
        DB_ID,
        COLLECTIONS.products,
        item.productId,
      )) as unknown as Product;
      await databases.updateDocument(DB_ID, COLLECTIONS.products, item.productId, {
        stock: Math.max(0, product.stock - item.qty),
      });
    } catch (err) {
      console.error("[orders] stock decrement failed for", item.productId, err);
    }
  }
}

export async function attachRazorpayOrder(orderId: string, razorpayOrderId: string): Promise<void> {
  const { databases } = createAdminClient();
  await databases.updateDocument(DB_ID, COLLECTIONS.orders, orderId, { razorpayOrderId });
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    const { databases } = createAdminClient();
    const doc = await databases.getDocument(DB_ID, COLLECTIONS.orders, orderId);
    return hydrateOrder(doc);
  } catch {
    return null;
  }
}

export async function getUserOrders(userId: string): Promise<Order[]> {
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.orders, [
      Query.equal("userId", userId),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]);
    return res.documents.map(hydrateOrder);
  } catch {
    return [];
  }
}

// ---- helpers ----------------------------------------------------------------

function sanitizeAddress(a: AddressInput) {
  return {
    fullName: a.fullName,
    mobile: a.mobile,
    house: a.house,
    area: a.area,
    landmark: a.landmark ?? "",
    pincode: a.pincode,
    city: a.city,
    state: a.state,
  };
}

function safeParse<T>(value: unknown): T {
  if (typeof value !== "string") return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return [] as unknown as T;
  }
}

/** Orders store items/address as JSON strings; hydrate them back to objects. */
function hydrateOrder(doc: unknown): Order {
  const raw = doc as Record<string, unknown>;
  return {
    ...(raw as unknown as Order),
    items: safeParse<OrderItem[]>(raw.items),
    address: safeParse(raw.address),
  };
}
