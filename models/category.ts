import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface CategoryDoc {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  image?: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    image: String,
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const CategoryModel = model("Category", categorySchema, "categories");
