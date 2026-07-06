import "server-only";

import { isValidObjectId } from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { OrderModel, ProductModel, toDTO, toDTOs } from "@/models";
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
  await dbConnect();

  // Fetch every cart product in one round-trip (avoids an N+1 query per line).
  // Guard against non-ObjectId ids (e.g. a stale cart built from demo fixtures)
  // so Mongoose doesn't throw a raw CastError — those simply won't match.
  const productIds = [...new Set(input.items.map((line) => line.productId))].filter((id) =>
    isValidObjectId(id),
  );
  const products = new Map(
    toDTOs<Product>(await ProductModel.find({ _id: { $in: productIds } }).lean()).map(
      (p) => [p.$id, p] as const,
    ),
  );

  const items: OrderItem[] = [];
  for (const line of input.items) {
    const product = products.get(line.productId);
    if (!product) {
      throw new Error("A product in your cart is no longer available");
    }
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

  const created = await OrderModel.create({
    userId,
    orderNo: no,
    items,
    address: sanitizeAddress(input.address),
    subtotal,
    shipping: SHIPPING,
    total,
    status: "pending",
    paymentStatus: "created",
  });
  const doc = toDTO<Order>(created.toObject());
  if (!doc) throw new Error("Failed to create order");

  return { orderId: doc.$id, orderNo: no, amountPaise: Math.round(total * 100), total };
}

/** Mark the order paid, confirm it, and decrement stock. */
export async function markOrderPaid(orderId: string): Promise<void> {
  await dbConnect();
  const order = toDTO<Order>(await OrderModel.findById(orderId).lean());
  if (!order) return;

  if (order.paymentStatus === "paid") return; // idempotent

  await OrderModel.updateOne(
    { _id: orderId },
    { $set: { paymentStatus: "paid", status: "confirmed" } },
  );

  // Decrement stock for every line in a single round-trip. Each line contributes
  // a decrement plus a clamp so stock never goes negative (mirrors the previous
  // per-item logic, but as one bulkWrite instead of 2×N sequential updates).
  const stockOps = order.items
    .filter((item) => isValidObjectId(item.productId))
    .flatMap((item) => [
      {
        updateOne: {
          filter: { _id: item.productId },
          update: { $inc: { stock: -item.qty } },
        },
      },
      {
        updateOne: {
          filter: { _id: item.productId, stock: { $lt: 0 } },
          update: { $set: { stock: 0 } },
        },
      },
    ]);
  if (stockOps.length > 0) {
    try {
      await ProductModel.bulkWrite(stockOps, { ordered: true });
    } catch (err) {
      console.error("[orders] stock decrement failed for order", orderId, err);
    }
  }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    await dbConnect();
    const doc = await OrderModel.findById(orderId).lean();
    return toDTO<Order>(doc);
  } catch {
    return null;
  }
}

export async function getUserOrders(userId: string): Promise<Order[]> {
  try {
    await dbConnect();
    const docs = await OrderModel.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
    return toDTOs<Order>(docs);
  } catch {
    return [];
  }
}

// ---- helpers ----------------------------------------------------------------

function sanitizeAddress(a: AddressInput) {
  return {
    fullName: a.fullName,
    house: a.house,
    area: a.area,
    landmark: a.landmark ?? "",
    pincode: a.pincode,
    city: a.city,
    state: a.state,
  };
}
