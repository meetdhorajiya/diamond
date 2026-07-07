import type { OrderStatus, PaymentStatus } from "@/lib/constants";

/** Common Appwrite document fields present on every document. */
export interface AppwriteDoc {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
}

export interface Category extends AppwriteDoc {
  name: string;
  slug: string;
  image?: string;
  order: number;
}

export interface Product extends AppwriteDoc {
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  images: string[]; // storage file ids or URLs (max 5)
  categoryId: string;
  categorySlug?: string;
  sku: string;
  stock: number;
  sizes: string[];
  colors: string[];
  fabric: string;
  trending: boolean;
  bestSeller: boolean;
  featured: boolean;
  ratingAvg: number;
  ratingCount: number;
  status: "active" | "draft" | "archived";
}

export interface Variant extends AppwriteDoc {
  productId: string;
  size: string;
  color: string;
  sku: string;
  stock: number;
  priceDelta: number;
}

export interface Address extends AppwriteDoc {
  userId: string;
  fullName: string;
  house: string;
  area: string;
  landmark?: string;
  pincode: string;
  city: string;
  state: string;
}

export interface UserProfile extends AppwriteDoc {
  email: string;
  name?: string;
  role: "customer";
}

/** A line item snapshot stored on the order (denormalised for history). */
export interface OrderItem {
  productId: string;
  name: string;
  image?: string;
  slug: string;
  size?: string;
  color?: string;
  qty: number;
  price: number; // price paid per unit
}

export interface Order extends AppwriteDoc {
  userId: string;
  orderNo: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  address: Omit<Address, keyof AppwriteDoc | "userId">;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
}

export interface Review extends AppwriteDoc {
  productId: string;
  userId: string;
  userName: string;
  rating: number; // 1..5
  title?: string;
  body: string;
}

export interface Banner extends AppwriteDoc {
  image: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaLink?: string;
  order: number;
  active: boolean;
}

export interface CmsPage extends AppwriteDoc {
  key: string; // e.g. "about", "privacy", "terms"
  title: string;
  content: string; // markdown / rich text
}

export interface AdminUser extends AppwriteDoc {
  email: string;
  passwordHash: string;
  name: string;
  role: "admin" | "manager";
}

/** Cart item as held in the client store (guest or logged-in). */
export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  image?: string;
  price: number;
  size?: string;
  color?: string;
  qty: number;
  maxStock: number;
}

export interface SessionUser {
  id: string;
  email: string;
  name?: string;
}

/** Global site settings - the emergency "freeze" / maintenance switch. */
export interface SiteSettings {
  /** When true, the storefront is taken offline and shows the maintenance screen. */
  maintenanceMode: boolean;
  /** Message customers see while frozen. */
  maintenanceMessage: string;
  /** Admin who last changed the setting (for display in the admin panel). */
  updatedByName?: string;
  /** ISO timestamp of the last change. */
  updatedAt?: string;
}
