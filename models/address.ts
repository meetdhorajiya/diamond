import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface AddressSnapshotDoc {
  fullName?: string;
  mobile?: string;
  house?: string;
  area?: string;
  landmark?: string;
  pincode?: string;
  city?: string;
  state?: string;
}
export interface AddressDoc extends AddressSnapshotDoc {
  _id: Types.ObjectId;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export const addressSnapshotSchema = new Schema(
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

export const AddressModel = model("Address", addressSchema, "addresses");
