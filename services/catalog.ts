import "server-only";

import { dbConnect } from "@/lib/mongodb";
import { ProductModel, CategoryModel, BannerModel, ReviewModel, toDTO, toDTOs } from "@/models";
import { isDev, mongoEnabled } from "@/lib/env";
import { getDevCategories, getDevProductBySlug, getDevProducts } from "@/lib/dev-store";
import {
  productFixtures,
  categoryFixtures,
  bannerFixtures,
  reviewFixtures,
} from "@/lib/data/fixtures";
import type { Banner, Category, Product, Review } from "@/types";

export interface ProductFilters {
  q?: string;
  category?: string; // slug
  trending?: boolean;
  bestSeller?: boolean;
  featured?: boolean;
  limit?: number;
}

// ---- Fixture-based implementation (dev / no backend) ------------------------

function filterFixtures(filters: ProductFilters): Product[] {
  let list = productFixtures.filter((p) => p.status === "active");
  const { q, category } = filters;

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
  if (filters.trending) list = list.filter((p) => p.trending);
  if (filters.bestSeller) list = list.filter((p) => p.bestSeller);
  if (filters.featured) list = list.filter((p) => p.featured);

  return [...list].sort((a, b) => b.$createdAt.localeCompare(a.$createdAt));
}

// ---- Public API -------------------------------------------------------------

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  if (!mongoEnabled) {
    if (isDev) return getDevProducts(filters);
    const list = filterFixtures(filters);
    return filters.limit ? list.slice(0, filters.limit) : list;
  }

  try {
    await dbConnect();
    const where: Record<string, unknown> = { status: "active" };
    if (filters.q) where.name = { $regex: filters.q, $options: "i" };
    if (filters.category) where.categorySlug = filters.category;
    if (filters.trending) where.trending = true;
    if (filters.bestSeller) where.bestSeller = true;
    if (filters.featured) where.featured = true;

    const docs = await ProductModel.find(where)
      .sort({ createdAt: -1 })
      .limit(filters.limit ?? 60)
      .lean();

    return toDTOs<Product>(docs);
  } catch (err) {
    console.error("[catalog] getProducts fell back to fixtures:", err);
    return filterFixtures(filters);
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!mongoEnabled) {
    if (isDev) return getDevProductBySlug(slug);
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
  if (!mongoEnabled) {
    if (isDev) return getDevCategories();
    return [...categoryFixtures].sort((a, b) => a.order - b.order);
  }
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
