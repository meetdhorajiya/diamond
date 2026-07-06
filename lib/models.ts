import "server-only";

import mongoose, { Schema, type Model } from "mongoose";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/constants";

/**
 * Mongoose models for Tebha. Each read is serialized via `toDTO` back to the
 * shape the UI already expects (`$id`, `$createdAt`, `$updatedAt`) so migrating
 * the database does not touch any component. Use `.lean()` in services and pass
 * results through `toDTO`.
 */

// ---- Serializer -------------------------------------------------------------
type Lean = Record<string, unknown> & {
  _id?: unknown;
  __v?: unknown;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

function iso(v: Date | string | undefined): string {
  if (!v) return new Date(0).toISOString();
  return v instanceof Date ? v.toISOString() : v;
}

/** Map a lean Mongo document to the app DTO shape. */
export function toDTO<T>(doc: Lean | null): T | null {
  if (!doc) return null;
  const { _id, __v, createdAt, updatedAt, ...rest } = doc;
  void __v;
  return {
    $id: _id != null ? String(_id) : "",
    $createdAt: iso(createdAt),
    $updatedAt: iso(updatedAt),
    ...rest,
  } as T;
}

export function toDTOs<T>(docs: Lean[]): T[] {
  return docs.map((d) => toDTO<T>(d)).filter((d): d is T => d !== null);
}

function model<T>(name: string, schema: Schema, collection: string): Model<T> {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema, collection);
}

// ---- Sub-schemas (embedded, no own _id) ------------------------------------
const orderItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    image: String,
    slug: { type: String, required: true },
    size: String,
    color: String,
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const addressSnapshotSchema = new Schema(
  {
    fullName: String,
    mobile: String,
    house: String,
    area: String,
    landmark: String,
    pincode: String,
    city: String,
    state: String,
  },
  { _id: false },
);

// ---- Collections ------------------------------------------------------------
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: String,
    role: { type: String, default: "customer" },
    emailVerified: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const addressSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    fullName: String,
    mobile: String,
    house: String,
    area: String,
    landmark: String,
    pincode: String,
    city: String,
    state: String,
  },
  { timestamps: true },
);

const categorySchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    image: String,
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const productSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, default: null },
    images: { type: [String], default: [] },
    categoryId: { type: String, index: true },
    categorySlug: { type: String, index: true },
    sku: { type: String, required: true, unique: true },
    stock: { type: Number, default: 0 },
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    fabric: { type: String, default: "" },
    trending: { type: Boolean, default: false, index: true },
    bestSeller: { type: Boolean, default: false, index: true },
    featured: { type: Boolean, default: false, index: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "draft", "archived"], default: "active", index: true },
  },
  { timestamps: true },
);
productSchema.index({ name: "text", description: "text" });
productSchema.index({ price: 1 });

const orderSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    orderNo: { type: String, required: true, unique: true },
    items: { type: [orderItemSchema], default: [] },
    address: { type: addressSnapshotSchema, default: {} },
    subtotal: { type: Number, required: true },
    shipping: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES as unknown as string[], default: "pending", index: true },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES as unknown as string[],
      default: "created",
      index: true,
    },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: String,
  },
  { timestamps: true },
);

const reviewSchema = new Schema(
  {
    productId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: String,
    body: { type: String, required: true },
  },
  { timestamps: true },
);

const cmsPageSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    content: { type: String, default: "" },
  },
  { timestamps: true },
);

const bannerSchema = new Schema(
  {
    image: { type: String, required: true },
    title: { type: String, required: true },
    subtitle: String,
    ctaLabel: String,
    ctaLink: String,
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

const adminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, enum: ["admin", "manager"], default: "admin" },
  },
  { timestamps: true },
);

// ---- Exports ----------------------------------------------------------------
export const UserModel = model("User", userSchema, "users");
export const AddressModel = model("Address", addressSchema, "addresses");
export const CategoryModel = model("Category", categorySchema, "categories");
export const ProductModel = model("Product", productSchema, "products");
export const OrderModel = model("Order", orderSchema, "orders");
export const ReviewModel = model("Review", reviewSchema, "reviews");
export const CmsPageModel = model("CmsPage", cmsPageSchema, "cms_pages");
export const BannerModel = model("Banner", bannerSchema, "banners");
export const AdminUserModel = model("AdminUser", adminUserSchema, "admin_users");
