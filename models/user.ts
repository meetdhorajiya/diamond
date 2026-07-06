import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface UserDoc {
  _id: Types.ObjectId;
  email: string;
  name?: string;
  role: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: String,
    role: { type: String, default: "customer" },
    emailVerified: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const UserModel = model("User", userSchema, "users");
