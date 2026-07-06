"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { GUEST_CART_KEY } from "@/lib/constants";
import type { CartItem } from "@/types";

/** Stable line key so the same product+variant merges quantities. */
export function lineKey(item: Pick<CartItem, "productId" | "size" | "color">): string {
  return `${item.productId}::${item.size ?? ""}::${item.color ?? ""}`;
}

/**
 * Effective per-line cap. Guards against carts persisted before `maxStock`
 * existed (or products with a missing/invalid stock), where an undefined cap
 * would turn quantity maths into NaN and silently drop the item.
 */
function stockCap(item: Pick<CartItem, "maxStock">): number {
  return Number.isFinite(item.maxStock) && (item.maxStock as number) > 0
    ? (item.maxStock as number)
    : Infinity;
}

/** Clamp a requested quantity to the range [1, maxStock]. */
function clampQty(item: Pick<CartItem, "maxStock">, qty: number): number {
  const requested = Number.isFinite(qty) ? qty : 1;
  return Math.max(1, Math.min(requested, stockCap(item)));
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (key: string) => void;
  updateQty: (key: string, qty: number) => void;
  clear: () => void;
  /** Merge a set of items (e.g. a guest cart) into the current cart. */
  mergeItems: (items: CartItem[]) => void;
  totalItems: () => number;
  subtotal: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) =>
        set((state) => {
          const key = lineKey(item);
          const existing = state.items.find((i) => lineKey(i) === key);
          if (existing) {
            const qty = clampQty(item, existing.qty + item.qty);
            return {
              items: state.items.map((i) => (lineKey(i) === key ? { ...i, qty } : i)),
            };
          }
          return { items: [...state.items, { ...item, qty: clampQty(item, item.qty) }] };
        }),

      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((i) => lineKey(i) !== key) })),

      updateQty: (key, qty) =>
        set((state) => ({
          items: state.items.map((i) =>
            lineKey(i) === key ? { ...i, qty: clampQty(i, qty) } : i,
          ),
        })),

      clear: () => set({ items: [] }),

      mergeItems: (incoming) =>
        set((state) => {
          const map = new Map(state.items.map((i) => [lineKey(i), { ...i }]));
          for (const item of incoming) {
            const key = lineKey(item);
            const existing = map.get(key);
            if (existing) {
              existing.qty = clampQty(existing, existing.qty + item.qty);
            } else {
              map.set(key, { ...item });
            }
          }
          return { items: Array.from(map.values()) };
        }),

      totalItems: () => get().items.reduce((sum, i) => sum + i.qty, 0),
      subtotal: () => get().items.reduce((sum, i) => sum + i.price * i.qty, 0),
    }),
    { name: GUEST_CART_KEY },
  ),
);
