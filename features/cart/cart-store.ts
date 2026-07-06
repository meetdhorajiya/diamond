"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { GUEST_CART_KEY } from "@/lib/constants";
import type { CartItem } from "@/types";

/** Stable line key so the same product+variant merges quantities. */
export function lineKey(item: Pick<CartItem, "productId" | "size" | "color">): string {
  return `${item.productId}::${item.size ?? ""}::${item.color ?? ""}`;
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
            const qty = Math.min(existing.qty + item.qty, item.maxStock);
            return {
              items: state.items.map((i) => (lineKey(i) === key ? { ...i, qty } : i)),
            };
          }
          return { items: [...state.items, { ...item, qty: Math.min(item.qty, item.maxStock) }] };
        }),

      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((i) => lineKey(i) !== key) })),

      updateQty: (key, qty) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              lineKey(i) === key ? { ...i, qty: Math.max(1, Math.min(qty, i.maxStock)) } : i,
            )
            .filter((i) => i.qty > 0),
        })),

      clear: () => set({ items: [] }),

      mergeItems: (incoming) =>
        set((state) => {
          const map = new Map(state.items.map((i) => [lineKey(i), { ...i }]));
          for (const item of incoming) {
            const key = lineKey(item);
            const existing = map.get(key);
            if (existing) {
              existing.qty = Math.min(existing.qty + item.qty, item.maxStock);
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
