import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface ProductDoc {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  images: string[];
  categoryId?: string;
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
  createdAt: Date;
  updatedAt: Date;
}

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

export const ProductModel = model("Product", productSchema, "products");
