import "server-only";

import { Schema, Types } from "mongoose";
import { model } from "./_serialize";
import { addressSnapshotSchema, type AddressSnapshotDoc } from "./address";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/constants";

// ---- Document interfaces (explicit - keep the type-checker bounded) ---------
export interface OrderItemDoc {
  productId: string;
  name: string;
  image?: string;
  slug: string;
  size?: string;
  color?: string;
  qty: number;
  price: number;
}
export interface OrderDoc {
  _id: Types.ObjectId;
  userId: string;
  orderNo: string;
  items: OrderItemDoc[];
  address: AddressSnapshotDoc;
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: Date;
  updatedAt: Date;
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

// ---- Collection -------------------------------------------------------------
const orderSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    orderNo: { type: String, required: true, unique: true },
    items: { type: [orderItemSchema], default: [] },
    address: { type: addressSnapshotSchema, default: {} },
    subtotal: { type: Number, required: true },
    shipping: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ORDER_STATUSES as unknown as string[],
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES as unknown as string[],
      default: "created",
      index: true,
    },
  },
  { timestamps: true },
);
// A user's own order history, newest first (getUserOrders).
orderSchema.index({ userId: 1, createdAt: -1 });
// Purchase-gate lookups: has this user paid for an order containing a product.
orderSchema.index({ userId: 1, paymentStatus: 1, "items.productId": 1 });

export const OrderModel = model("Order", orderSchema, "orders");
