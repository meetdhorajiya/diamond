import type { MetadataRoute } from "next";
import { getProducts, getCategories } from "@/services/catalog";
import { BRAND } from "@/lib/constants";

const BASE = BRAND.url.replace(/\/$/, "");

/** Static, content and policy routes that always exist. */
const STATIC_PATHS = [
  "/",
  "/shop",
  "/categories",
  "/about",
  "/contact",
  "/faq",
  "/privacy-policy",
  "/terms",
  "/refund-policy",
  "/shipping-policy",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: path === "/" || path === "/shop" ? "daily" : "monthly",
    priority: path === "/" ? 1 : path === "/shop" ? 0.9 : 0.5,
  }));

  const [products, categories] = await Promise.all([
    getProducts().catch(() => []),
    getCategories().catch(() => []),
  ]);

  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${BASE}/product/${product.slug}`,
    lastModified: product.$updatedAt ? new Date(product.$updatedAt) : now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const categoryEntries: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${BASE}/shop?category=${category.slug}`,
    lastModified: category.$updatedAt ? new Date(category.$updatedAt) : now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticEntries, ...categoryEntries, ...productEntries];
}
