"use client";

import { Query, Permission, Role, ID } from "appwrite";
import { databases, DB_ID } from "@/lib/appwrite/client";
import { COLLECTIONS } from "@/lib/constants";
import type { AddressInput } from "@/lib/validations";
import type { Address, Order, OrderItem } from "@/types";

/**
 * Browser-side helpers for the logged-in customer's own data. All reads/writes
 * are permission-scoped to the current user via their Appwrite session.
 */

/** The single saved delivery address for a user, or null if none yet. */
export async function getMyAddress(userId: string): Promise<Address | null> {
  const res = await databases.listDocuments(DB_ID, COLLECTIONS.addresses, [
    Query.equal("userId", userId),
    Query.limit(1),
  ]);
  const doc = res.documents[0];
  return doc ? (doc as unknown as Address) : null;
}

/**
 * Upsert the user's single delivery address. Creates one document if none
 * exists, otherwise updates the existing one. Document is readable/writable
 * only by its owner.
 */
export async function saveMyAddress(
  userId: string,
  data: AddressInput,
): Promise<Address> {
  const payload = {
    userId,
    fullName: data.fullName,
    mobile: data.mobile,
    house: data.house,
    area: data.area,
    landmark: data.landmark ?? "",
    pincode: data.pincode,
    city: data.city,
    state: data.state,
  };

  const existing = await getMyAddress(userId);
  if (existing) {
    const updated = await databases.updateDocument(
      DB_ID,
      COLLECTIONS.addresses,
      existing.$id,
      payload,
    );
    return updated as unknown as Address;
  }

  const created = await databases.createDocument(
    DB_ID,
    COLLECTIONS.addresses,
    ID.unique(),
    payload,
    [
      Permission.read(Role.user(userId)),
      Permission.update(Role.user(userId)),
      Permission.delete(Role.user(userId)),
    ],
  );
  return created as unknown as Address;
}

/** A raw order document as stored, with items/address as JSON strings. */
interface RawOrderDoc extends Omit<Order, "items" | "address"> {
  items: string;
  address: string;
}

/** Parse the stringified items/address fields on a client-read order. */
function hydrateOrder(raw: RawOrderDoc): Order {
  let items: OrderItem[] = [];
  let address: Order["address"];
  try {
    items = JSON.parse(raw.items) as OrderItem[];
  } catch {
    items = [];
  }
  try {
    address = JSON.parse(raw.address) as Order["address"];
  } catch {
    address = {} as Order["address"];
  }
  return { ...(raw as unknown as Order), items, address };
}

/** All orders for the user, newest first. */
export async function getMyOrders(userId: string): Promise<Order[]> {
  const res = await databases.listDocuments(DB_ID, COLLECTIONS.orders, [
    Query.equal("userId", userId),
    Query.orderDesc("$createdAt"),
    Query.limit(100),
  ]);
  return res.documents.map((d) => hydrateOrder(d as unknown as RawOrderDoc));
}

/** A single order, but only if it belongs to the user. */
export async function getMyOrder(userId: string, orderId: string): Promise<Order | null> {
  try {
    const doc = await databases.getDocument(DB_ID, COLLECTIONS.orders, orderId);
    const order = hydrateOrder(doc as unknown as RawOrderDoc);
    if (order.userId !== userId) return null;
    return order;
  } catch {
    return null;
  }
}
