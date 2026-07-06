import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface ReviewDoc {
  _id: Types.ObjectId;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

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
// Product review lists are always filtered by product and sorted newest-first.
reviewSchema.index({ productId: 1, createdAt: -1 });

export const ReviewModel = model("Review", reviewSchema, "reviews");
