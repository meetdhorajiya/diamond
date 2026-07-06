import "server-only";

import { revalidatePath } from "next/cache";

/**
 * On-demand ISR cache invalidation.
 *
 * The storefront content pages are rendered with a time-based `revalidate`
 * window (see each page's segment config). These helpers let admin mutations
 * bust the relevant cached pages immediately, so an edit is reflected on the
 * live site without waiting for the window to elapse.
 *
 * `revalidatePath` never performs I/O, but we guard every call so a cache miss
 * can never turn a successful DB write into a failed admin request.
 */
function safeRevalidate(path: string): void {
  try {
    revalidatePath(path);
  } catch (err) {
    console.error("[revalidate] failed for", path, err);
  }
}

/**
 * Bust the entire storefront tree. Used when the emergency freeze (maintenance
 * mode) is toggled so every cached store page re-renders through the layout
 * gate and immediately shows — or clears — the maintenance screen.
 */
export function revalidateStore(): void {
  try {
    revalidatePath("/", "layout");
  } catch (err) {
    console.error("[revalidate] store layout failed", err);
  }
}

/** Catalog-driven storefront listings (home, shop, categories). */
export function revalidateCatalog(): void {
  safeRevalidate("/");
  safeRevalidate("/shop");
  safeRevalidate("/categories");
}

/** A single product detail page plus the catalog listings that reference it. */
export function revalidateProduct(slug?: string | null): void {
  revalidateCatalog();
  if (slug) safeRevalidate(`/product/${slug}`);
}

/** Homepage banners live on the home (and effectively the catalog) surface. */
export function revalidateBanners(): void {
  safeRevalidate("/");
}

const CMS_PATHS: Record<string, string> = {
  about: "/about",
  contact: "/contact",
  privacy: "/privacy-policy",
  terms: "/terms",
  refund: "/refund-policy",
  shipping: "/shipping-policy",
};

/** A CMS-backed content page, keyed by its CMS key. */
export function revalidateCmsPage(key: string): void {
  const path = CMS_PATHS[key];
  if (path) safeRevalidate(path);
}
