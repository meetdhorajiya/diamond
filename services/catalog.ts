import "server-only";

import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { appwriteServerEnabled } from "@/lib/env";
import { COLLECTIONS, type SortOption } from "@/lib/constants";
import {
  productFixtures,
  categoryFixtures,
  bannerFixtures,
  reviewFixtures,
} from "@/lib/data/fixtures";
import { effectivePrice } from "@/lib/utils";
import type { Banner, Category, Product, Review } from "@/types";

export interface ProductFilters {
  q?: string;
  category?: string; // slug
  color?: string;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  minRating?: number;
  trending?: boolean;
  bestSeller?: boolean;
  featured?: boolean;
  sort?: SortOption;
  limit?: number;
}

// ---- Fixture-based implementation (dev / no backend) ------------------------

function filterFixtures(filters: ProductFilters): Product[] {
  let list = productFixtures.filter((p) => p.status === "active");
  const { q, category, color, size, minPrice, maxPrice, inStock, minRating } = filters;

  if (q) {
    const needle = q.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle) ||
        p.fabric.toLowerCase().includes(needle),
    );
  }
  if (category) list = list.filter((p) => p.categorySlug === category);
  if (color) list = list.filter((p) => p.colors.includes(color));
  if (size) list = list.filter((p) => p.sizes.includes(size));
  if (typeof minPrice === "number")
    list = list.filter((p) => effectivePrice(p.price, p.discountPrice) >= minPrice);
  if (typeof maxPrice === "number")
    list = list.filter((p) => effectivePrice(p.price, p.discountPrice) <= maxPrice);
  if (inStock) list = list.filter((p) => p.stock > 0);
  if (typeof minRating === "number") list = list.filter((p) => p.ratingAvg >= minRating);
  if (filters.trending) list = list.filter((p) => p.trending);
  if (filters.bestSeller) list = list.filter((p) => p.bestSeller);
  if (filters.featured) list = list.filter((p) => p.featured);

  return sortProducts(list, filters.sort);
}

function sortProducts(list: Product[], sort?: ProductFilters["sort"]): Product[] {
  const sorted = [...list];
  switch (sort) {
    case "price_asc":
      sorted.sort(
        (a, b) => effectivePrice(a.price, a.discountPrice) - effectivePrice(b.price, b.discountPrice),
      );
      break;
    case "price_desc":
      sorted.sort(
        (a, b) => effectivePrice(b.price, b.discountPrice) - effectivePrice(a.price, a.discountPrice),
      );
      break;
    case "popularity":
      sorted.sort((a, b) => b.ratingCount - a.ratingCount);
      break;
    default: // newest
      sorted.sort((a, b) => b.$createdAt.localeCompare(a.$createdAt));
  }
  return sorted;
}

// ---- Public API -------------------------------------------------------------

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  if (!appwriteServerEnabled) {
    const list = filterFixtures(filters);
    return filters.limit ? list.slice(0, filters.limit) : list;
  }

  try {
    const { databases } = createAdminClient();
    const queries = [Query.equal("status", "active"), Query.limit(filters.limit ?? 60)];
    if (filters.q) queries.push(Query.search("name", filters.q));
    if (filters.category) queries.push(Query.equal("categorySlug", filters.category));
    if (filters.trending) queries.push(Query.equal("trending", true));
    if (filters.bestSeller) queries.push(Query.equal("bestSeller", true));
    if (filters.featured) queries.push(Query.equal("featured", true));
    if (filters.inStock) queries.push(Query.greaterThan("stock", 0));

    switch (filters.sort) {
      case "price_asc":
        queries.push(Query.orderAsc("price"));
        break;
      case "price_desc":
        queries.push(Query.orderDesc("price"));
        break;
      case "popularity":
        queries.push(Query.orderDesc("ratingCount"));
        break;
      default:
        queries.push(Query.orderDesc("$createdAt"));
    }

    const res = await databases.listDocuments(DB_ID, COLLECTIONS.products, queries);
    let list = res.documents as unknown as Product[];
    // Client-side refinement for filters Appwrite can't combine cheaply.
    if (filters.color) list = list.filter((p) => p.colors?.includes(filters.color!));
    if (filters.size) list = list.filter((p) => p.sizes?.includes(filters.size!));
    if (typeof filters.minPrice === "number")
      list = list.filter((p) => effectivePrice(p.price, p.discountPrice) >= filters.minPrice!);
    if (typeof filters.maxPrice === "number")
      list = list.filter((p) => effectivePrice(p.price, p.discountPrice) <= filters.maxPrice!);
    if (typeof filters.minRating === "number")
      list = list.filter((p) => p.ratingAvg >= filters.minRating!);
    return list;
  } catch (err) {
    console.error("[catalog] getProducts fell back to fixtures:", err);
    return filterFixtures(filters);
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!appwriteServerEnabled) {
    return productFixtures.find((p) => p.slug === slug) ?? null;
  }
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.products, [
      Query.equal("slug", slug),
      Query.limit(1),
    ]);
    return (res.documents[0] as unknown as Product) ?? null;
  } catch (err) {
    console.error("[catalog] getProductBySlug fell back to fixtures:", err);
    return productFixtures.find((p) => p.slug === slug) ?? null;
  }
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const list = await getProducts({ category: product.categorySlug, limit: limit + 1 });
  return list.filter((p) => p.$id !== product.$id).slice(0, limit);
}

export async function getCategories(): Promise<Category[]> {
  if (!appwriteServerEnabled) return [...categoryFixtures].sort((a, b) => a.order - b.order);
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.categories, [
      Query.orderAsc("order"),
      Query.limit(50),
    ]);
    return res.documents as unknown as Category[];
  } catch {
    return [...categoryFixtures].sort((a, b) => a.order - b.order);
  }
}

export async function getBanners(): Promise<Banner[]> {
  if (!appwriteServerEnabled) return bannerFixtures.filter((b) => b.active);
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.banners, [
      Query.equal("active", true),
      Query.orderAsc("order"),
      Query.limit(10),
    ]);
    return res.documents as unknown as Banner[];
  } catch {
    return bannerFixtures.filter((b) => b.active);
  }
}

export async function getProductReviews(productId: string): Promise<Review[]> {
  if (!appwriteServerEnabled) return reviewFixtures.filter((r) => r.productId === productId);
  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.reviews, [
      Query.equal("productId", productId),
      Query.orderDesc("$createdAt"),
      Query.limit(50),
    ]);
    return res.documents as unknown as Review[];
  } catch {
    return reviewFixtures.filter((r) => r.productId === productId);
  }
}
