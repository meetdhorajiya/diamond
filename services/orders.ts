import "server-only";

import { dbConnect } from "@/lib/mongodb";
import { OrderModel, ProductModel, toDTO, toDTOs } from "@/lib/models";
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

  const items: OrderItem[] = [];
  for (const line of input.items) {
    const product = toDTO<Product>(await ProductModel.findById(line.productId).lean());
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

/** After signature verification: mark paid, confirm, and decrement stock. */
export async function markOrderPaid(orderId: string, razorpayPaymentId: string): Promise<void> {
  await dbConnect();
  const order = toDTO<Order>(await OrderModel.findById(orderId).lean());
  if (!order) return;

  if (order.paymentStatus === "paid") return; // idempotent

  await OrderModel.updateOne(
    { _id: orderId },
    { $set: { paymentStatus: "paid", status: "confirmed", razorpayPaymentId } },
  );

  for (const item of order.items) {
    try {
      await ProductModel.updateOne({ _id: item.productId }, { $inc: { stock: -item.qty } });
      await ProductModel.updateOne(
        { _id: item.productId, stock: { $lt: 0 } },
        { $set: { stock: 0 } },
      );
    } catch (err) {
      console.error("[orders] stock decrement failed for", item.productId, err);
    }
  }
}

export async function attachRazorpayOrder(orderId: string, razorpayOrderId: string): Promise<void> {
  await dbConnect();
  await OrderModel.updateOne({ _id: orderId }, { $set: { razorpayOrderId } });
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
    mobile: a.mobile,
    house: a.house,
    area: a.area,
    landmark: a.landmark ?? "",
    pincode: a.pincode,
    city: a.city,
    state: a.state,
  };
}
