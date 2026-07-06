/** Brand + app-wide constants. Single source of truth for copy and IDs. */

export const BRAND = {
  name: "Tebha",
  tagline: "Since 2023",
  legalName: "Runiverse Technologies",
  developer: "Runiverse-Technologies",
  description:
    "Tebha: natural cotton-linen womenswear, thoughtfully made in India since 2023. Soft, breathable, everyday elegance.",
  instagram: "https://www.instagram.com/tebha_2023",
  supportEmail: "support@tebha.in",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://tebha.in",
} as const;

/** Appwrite collection ids — keep in sync with scripts/setup-appwrite.ts. */
export const COLLECTIONS = {
  users: "users",
  addresses: "addresses",
  categories: "categories",
  products: "products",
  variants: "variants",
  orders: "orders",
  orderItems: "order_items",
  reviews: "reviews",
  cmsPages: "cms_pages",
  banners: "banners",
  adminUsers: "admin_users",
} as const;

/** Appwrite storage bucket ids. */
export const BUCKETS = {
  productImages: "product-images",
  // Appwrite Cloud's free plan caps the number of buckets, so product + banner
  // images share the single "product-images" bucket. Split back out to a
  // dedicated "banner-images" bucket once on a plan that allows a second one.
  bannerImages: "product-images",
} as const;

export const MAX_PRODUCT_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const LOW_STOCK_THRESHOLD = 10;

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

/** Ordered lifecycle used by the customer status tracker. */
export const ORDER_TRACK_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
];

export const PAYMENT_STATUSES = ["created", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SESSION_COOKIE = "tebha_session"; // customer access JWT
export const SESSION_REFRESH_COOKIE = "tebha_refresh"; // customer refresh JWT
export const ADMIN_SESSION_COOKIE = "tebha_admin";
export const GUEST_CART_KEY = "tebha_guest_cart";

/** Singleton key for the global site-settings document. */
export const SITE_SETTINGS_KEY = "site";

/**
 * Default copy shown to customers when the admin freezes the storefront.
 * Editable per-incident from the admin panel; this is the fallback.
 */
export const DEFAULT_MAINTENANCE_MESSAGE =
  "Oops! Tebha is facing a technical issue. Please try again after some time — we'll be back soon.";
