import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface CmsPageDoc {
  _id: Types.ObjectId;
  key: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const cmsPageSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    content: { type: String, default: "" },
  },
  { timestamps: true },
);

export const CmsPageModel = model("CmsPage", cmsPageSchema, "cms_pages");
