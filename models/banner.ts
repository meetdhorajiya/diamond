import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface BannerDoc {
  _id: Types.ObjectId;
  image: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaLink?: string;
  order: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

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

export const BannerModel = model("Banner", bannerSchema, "banners");
