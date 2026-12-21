import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { effectivePrice, slugify } from "@/lib/utils";
import type { CreateOrderInput, AddressInput, ProductInput } from "@/lib/validations";
import type { Address, Category, Order, OrderItem, Product } from "@/types";

const STORE_PATH = path.join(process.cwd(), ".local-data", "dev-store.json");

export interface DevUserRecord {
  id: string;
  email: string;
  name: string;
  role: "admin" | "customer";
  createdAt: string;
}

export interface DevStoreData {
  users: DevUserRecord[];
  categories: Category[];
  products: Product[];
  addresses: Record<string, Address>;
  orders: Order[];
}

export async function readDevStore(): Promise<DevStoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DevStoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      addresses: parsed.addresses ?? {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return { users: [], categories: [], products: [], addresses: {}, orders: [] };
  }
}

export async function writeDevStore(data: DevStoreData): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

// ---- Products & Categories --------------------------------------------------

export async function getDevCategories(): Promise<Category[]> {
  const store = await readDevStore();
  return [...store.categories].sort((a, b) => a.order - b.order);
}

export async function getDevProducts(filters?: {
  q?: string;
  category?: string;
  trending?: boolean;
  bestSeller?: boolean;
  featured?: boolean;
  limit?: number;
  includeAllStatuses?: boolean;
}): Promise<Product[]> {
  const store = await readDevStore();
  let list = filters?.includeAllStatuses
    ? [...store.products]
    : store.products.filter((p) => p.status === "active");

  if (filters?.q) {
    const needle = filters.q.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle) ||
        p.fabric.toLowerCase().includes(needle),
    );
  }
  if (filters?.category) list = list.filter((p) => p.categorySlug === filters.category);
  if (filters?.trending) list = list.filter((p) => p.trending);
  if (filters?.bestSeller) list = list.filter((p) => p.bestSeller);
  if (filters?.featured) list = list.filter((p) => p.featured);

  list.sort((a, b) => b.$createdAt.localeCompare(a.$createdAt));
  return filters?.limit ? list.slice(0, filters.limit) : list;
}

export async function getDevProductById(id: string): Promise<Product | null> {
  const store = await readDevStore();
  return store.products.find((p) => p.$id === id) ?? null;
}

export async function getDevProductBySlug(slug: string): Promise<Product | null> {
  const store = await readDevStore();
  return store.products.find((p) => p.slug === slug) ?? null;
}

export async function createDevProduct(data: ProductInput, images: string[]): Promise<Product> {
  const store = await readDevStore();
  const cat = store.categories.find((c) => c.$id === data.categoryId);
  const now = new Date().toISOString();
  const product: Product = {
    $id: `dev-prod-${crypto.randomBytes(6).toString("hex")}`,
    $createdAt: now,
    $updatedAt: now,
    name: data.name,
    slug: slugify(data.name),
    description: data.description,
    price: data.price,
    discountPrice: data.discountPrice ?? null,
    images: images.slice(0, 5),
    categoryId: data.categoryId,
    categorySlug: cat?.slug ?? "",
    sku: data.sku,
    stock: data.stock,
    sizes: data.sizes,
    colors: data.colors,
    fabric: data.fabric,
    trending: data.trending,
    bestSeller: data.bestSeller,
    featured: data.featured,
    ratingAvg: 0,
    ratingCount: 0,
    status: data.status,
  };
  store.products.unshift(product);
  await writeDevStore(store);
  return product;
}

export async function updateDevProduct(
  id: string,
  data: ProductInput,
  images: string[],
): Promise<Product | null> {
  const store = await readDevStore();
  const idx = store.products.findIndex((p) => p.$id === id);
  if (idx === -1) return null;
  const cat = store.categories.find((c) => c.$id === data.categoryId);
  const existing = store.products[idx]!;
  const updated: Product = {
    ...existing,
    $updatedAt: new Date().toISOString(),
    name: data.name,
    slug: slugify(data.name),
    description: data.description,
    price: data.price,
    discountPrice: data.discountPrice ?? null,
    images: images.slice(0, 5),
    categoryId: data.categoryId,
    categorySlug: cat?.slug ?? existing.categorySlug,
    sku: data.sku,
    stock: data.stock,
    sizes: data.sizes,
    colors: data.colors,
    fabric: data.fabric,
    trending: data.trending,
    bestSeller: data.bestSeller,
    featured: data.featured,
    status: data.status,
  };
  store.products[idx] = updated;
  await writeDevStore(store);
  return updated;
}

export async function deleteDevProduct(id: string): Promise<Product | null> {
  const store = await readDevStore();
  const idx = store.products.findIndex((p) => p.$id === id);
  if (idx === -1) return null;
  const [removed] = store.products.splice(idx, 1);
  await writeDevStore(store);
  return removed ?? null;
}

// ---- Addresses --------------------------------------------------------------

export async function getDevAddress(userId: string): Promise<Address | null> {
  const store = await readDevStore();
  return store.addresses[userId] ?? null;
}

export async function upsertDevAddress(userId: string, data: AddressInput): Promise<Address> {
  const store = await readDevStore();
  const now = new Date().toISOString();
  const existing = store.addresses[userId];
  const address: Address = {
    $id: existing?.$id ?? `addr-${userId}`,
    $createdAt: existing?.$createdAt ?? now,
    $updatedAt: now,
    userId,
    fullName: data.fullName,
    house: data.house,
    area: data.area,
    landmark: data.landmark ?? "",
    pincode: data.pincode,
    city: data.city,
    state: data.state,
  };
  store.addresses[userId] = address;
  await writeDevStore(store);
  return address;
}

// ---- Orders -----------------------------------------------------------------

function orderNo(seed: number): string {
  return `TBH-${seed.toString(36).toUpperCase()}-${Math.floor((seed % 9000) + 1000)}`;
}

export async function createDevOrder(
  userId: string,
  input: CreateOrderInput,
): Promise<{ orderId: string; orderNo: string }> {
  const store = await readDevStore();
  const products = new Map(store.products.map((p) => [p.$id, p] as const));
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
  const now = new Date().toISOString();
  const id = `dev-ord-${crypto.randomBytes(6).toString("hex")}`;
  const no = orderNo(Date.now());

  const order: Order = {
    $id: id,
    $createdAt: now,
    $updatedAt: now,
    userId,
    orderNo: no,
    items,
    address: {
      fullName: input.address.fullName,
      house: input.address.house,
      area: input.address.area,
      landmark: input.address.landmark ?? "",
      pincode: input.address.pincode,
      city: input.address.city,
      state: input.address.state,
    },
    subtotal,
    shipping: 0,
    total: subtotal,
    status: "confirmed",
    paymentStatus: "paid",
  };

  store.orders.unshift(order);
  await writeDevStore(store);

  return { orderId: id, orderNo: no };
}

export async function getDevUserOrders(userId: string): Promise<Order[]> {
  const store = await readDevStore();
  return store.orders.filter((o) => o.userId === userId);
}

export async function getDevAllOrders(): Promise<Order[]> {
  const store = await readDevStore();
  return store.orders;
}

export async function getDevOrderById(orderId: string): Promise<Order | null> {
  const store = await readDevStore();
  return store.orders.find((o) => o.$id === orderId) ?? null;
}

export async function getDevCustomers() {
  const store = await readDevStore();
  const stats = new Map<string, { count: number; spend: number }>();
  for (const o of store.orders) {
    const cur = stats.get(o.userId) ?? { count: 0, spend: 0 };
    cur.count += 1;
    if (o.paymentStatus === "paid") cur.spend += o.total;
    stats.set(o.userId, cur);
  }
  return store.users
    .filter((u) => u.role === "customer")
    .map((u) => {
      const s = stats.get(u.id);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        createdAt: u.createdAt,
        orderCount: s?.count ?? 0,
        totalSpend: s?.spend ?? 0,
      };
    });
}
