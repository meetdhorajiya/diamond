import type { Order, OrderItem } from "@/types";

type OrderAddress = Order["address"];

/**
 * Orders now arrive from the API with `items` and `address` as native objects
 * (Mongo stores them as embedded documents), so no JSON parsing is needed. This
 * remains a light defensive normaliser that guarantees the expected shape.
 */
export function normalizeOrder(order: Order): Order {
  return {
    ...order,
    items: Array.isArray(order.items) ? order.items : ([] as OrderItem[]),
    address: (order.address ?? {}) as OrderAddress,
  };
}
