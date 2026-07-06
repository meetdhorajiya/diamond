"use client";

import type { AddressInput } from "@/lib/validations";
import type { Address, Order } from "@/types";

/**
 * Browser-side helpers for the logged-in customer's own data. Each is a thin
 * same-origin fetch wrapper; the session cookie is sent automatically, so the
 * `userId` argument is accepted for signature compatibility but ignored — the
 * server derives the user from the session.
 */

/** The single saved delivery address for the caller, or null if none yet. */
export async function getMyAddress(userId: string): Promise<Address | null> {
  void userId;
  const res = await fetch("/api/account/address");
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { address?: Address | null };
  return data.address ?? null;
}

/** Upsert the caller's single delivery address. */
export async function saveMyAddress(userId: string, data: AddressInput): Promise<Address> {
  void userId;
  const res = await fetch("/api/account/address", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Could not save address");
  const json = (await res.json()) as { address: Address };
  return json.address;
}

/** All orders for the caller, newest first. */
export async function getMyOrders(userId: string): Promise<Order[]> {
  void userId;
  const res = await fetch("/api/orders");
  if (!res.ok) return [];
  const data = (await res.json().catch(() => ({}))) as { orders?: Order[] };
  return data.orders ?? [];
}

/** A single order, but only if it belongs to the caller. */
export async function getMyOrder(userId: string, orderId: string): Promise<Order | null> {
  void userId;
  const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { order?: Order | null };
  return data.order ?? null;
}
