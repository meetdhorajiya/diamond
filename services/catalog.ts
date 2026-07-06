import "server-only";

import type { FilterQuery, SortOrder } from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { ProductModel, CategoryModel, BannerModel, ReviewModel, toDTO, toDTOs } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import { type SortOption } from "@/lib/constants";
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

/** Map the sort option to a Mongoose sort spec. */
function sortSpec(sort?: ProductFilters["sort"]): Record<string, SortOrder> {
  switch (sort) {
    case "price_asc":
      return { price: 1 };
    case "price_desc":
      return { price: -1 };
    case "popularity":
      return { ratingCount: -1 };
    default:
      return { createdAt: -1 };
  }
}

// ---- Public API -------------------------------------------------------------

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  if (!mongoEnabled) {
    const list = filterFixtures(filters);
    return filters.limit ? list.slice(0, filters.limit) : list;
  }

  try {
    await dbConnect();
    const where: FilterQuery<Product> = { status: "active" };
    if (filters.q) where.name = { $regex: filters.q, $options: "i" };
    if (filters.category) where.categorySlug = filters.category;
    if (filters.trending) where.trending = true;
    if (filters.bestSeller) where.bestSeller = true;
    if (filters.featured) where.featured = true;
    if (filters.inStock) where.stock = { $gt: 0 };

    const docs = await ProductModel.find(where)
      .sort(sortSpec(filters.sort))
      .limit(filters.limit ?? 60)
      .lean();

    let list = toDTOs<Product>(docs);
    // Client-side refinement for filters that don't map cleanly to a single query.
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
  if (!mongoEnabled) {
    return productFixtures.find((p) => p.slug === slug) ?? null;
  }
  try {
    await dbConnect();
    const doc = await ProductModel.findOne({ slug }).lean();
    return toDTO<Product>(doc) ?? null;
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
  if (!mongoEnabled) return [...categoryFixtures].sort((a, b) => a.order - b.order);
  try {
    await dbConnect();
    const docs = await CategoryModel.find().sort({ order: 1 }).limit(50).lean();
    return toDTOs<Category>(docs);
  } catch {
    return [...categoryFixtures].sort((a, b) => a.order - b.order);
  }
}

export async function getBanners(): Promise<Banner[]> {
  if (!mongoEnabled) return bannerFixtures.filter((b) => b.active);
  try {
    await dbConnect();
    const docs = await BannerModel.find({ active: true }).sort({ order: 1 }).limit(10).lean();
    return toDTOs<Banner>(docs);
  } catch {
    return bannerFixtures.filter((b) => b.active);
  }
}

export async function getProductReviews(productId: string): Promise<Review[]> {
  if (!mongoEnabled) return reviewFixtures.filter((r) => r.productId === productId);
  try {
    await dbConnect();
    const docs = await ReviewModel.find({ productId }).sort({ createdAt: -1 }).limit(50).lean();
    return toDTOs<Review>(docs);
  } catch {
    return reviewFixtures.filter((r) => r.productId === productId);
  }
}

/**
 * Recompute a product's ratingAvg/ratingCount from its reviews and persist them.
 * Called after a review is created/updated/deleted so the product card stays
 * in sync. No-op when Mongo is unavailable.
 */
export async function recomputeProductRating(productId: string): Promise<void> {
  if (!mongoEnabled) return;
  await dbConnect();
  const reviews = toDTOs<Review>(await ReviewModel.find({ productId }).select("rating").lean());
  const ratingCount = reviews.length;
  const ratingAvg =
    ratingCount > 0
      ? Math.round((reviews.reduce((sum, r) => sum + (r.rating ?? 0), 0) / ratingCount) * 10) / 10
      : 0;
  await ProductModel.updateOne({ _id: productId }, { $set: { ratingAvg, ratingCount } });
}
