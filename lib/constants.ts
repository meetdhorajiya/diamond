/** Brand + app-wide constants. Single source of truth for copy and IDs. */

export const BRAND = {
  name: "Eva",
  tagline: "Certified Loose Diamonds",
  legalName: "Eva",
  description:
    "Eva: GIA and IGI certified loose natural diamonds, ethically sourced and precision graded for brilliance.",
  instagram: "https://www.instagram.com/eva_diamonds",
  supportEmail: "evaexport.tech@gmail.com",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://eva.in",
} as const;

export const MAX_PRODUCT_IMAGES = 5;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel Free Tier body limit is 4.5 MB)
export const LOW_STOCK_THRESHOLD = 5;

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

export const SESSION_COOKIE = "eva_session"; // customer access JWT
export const SESSION_REFRESH_COOKIE = "eva_refresh"; // customer refresh JWT
export const ADMIN_SESSION_COOKIE = "eva_admin";
export const GUEST_CART_KEY = "eva_guest_cart";

/** Singleton key for the global site-settings document. */
export const SITE_SETTINGS_KEY = "site";

/**
 * Default copy shown to customers when the admin freezes the storefront.
 * Editable per-incident from the admin panel; this is the fallback.
 */
export const DEFAULT_MAINTENANCE_MESSAGE =
  "Eva is currently undergoing scheduled vault maintenance. Please check back shortly.";
