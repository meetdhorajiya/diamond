/** Brand + app-wide constants. Single source of truth for copy and IDs. */

export const BRAND = {
  name: "Demo",
  tagline: "Certified Loose Diamonds",
  legalName: "Runiverse Technologies",
  developer: "Runiverse-Technologies",
  description:
    "Demo: GIA and IGI certified loose natural diamonds, ethically sourced and precision graded for brilliance.",
  instagram: "https://www.instagram.com/demo_diamonds",
  supportEmail: "support@demo.in",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://demo.in",
} as const;

export const MAX_PRODUCT_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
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

export const SESSION_COOKIE = "demo_session"; // customer access JWT
export const SESSION_REFRESH_COOKIE = "demo_refresh"; // customer refresh JWT
export const ADMIN_SESSION_COOKIE = "demo_admin";
export const GUEST_CART_KEY = "demo_guest_cart";

/** Singleton key for the global site-settings document. */
export const SITE_SETTINGS_KEY = "site";

/**
 * Default copy shown to customers when the admin freezes the storefront.
 * Editable per-incident from the admin panel; this is the fallback.
 */
export const DEFAULT_MAINTENANCE_MESSAGE =
  "Demo is currently undergoing scheduled vault maintenance. Please check back shortly.";
