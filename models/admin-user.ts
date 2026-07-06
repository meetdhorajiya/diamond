import "server-only";
import { Schema, Types } from "mongoose";
import { model } from "./_serialize";

export interface AdminUserDoc {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  role: "admin" | "manager";
  createdAt: Date;
  updatedAt: Date;
}

const adminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, enum: ["admin", "manager"], default: "admin" },
  },
  { timestamps: true },
);

export const AdminUserModel = model("AdminUser", adminUserSchema, "admin_users");
