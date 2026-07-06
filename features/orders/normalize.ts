import type { Order, OrderItem } from "@/types";

type OrderAddress = Order["address"];

function safeParse<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value !== "string") return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/**
 * Orders store `items` and `address` as JSON strings in Appwrite. When an order
 * is read on the client it may arrive un-hydrated, so normalise defensively —
 * this is a no-op for already-hydrated objects.
 */
export function normalizeOrder(order: Order): Order {
  return {
    ...order,
    items: safeParse<OrderItem[]>(order.items, []),
    address: safeParse<OrderAddress>(order.address, {} as OrderAddress),
  };
}
