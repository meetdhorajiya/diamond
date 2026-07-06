import "server-only";

import crypto from "node:crypto";
import Razorpay from "razorpay";
import { publicEnv, serverEnv, razorpayEnabled } from "@/lib/env";

let instance: Razorpay | null = null;

export function getRazorpay(): Razorpay | null {
  if (!razorpayEnabled) return null;
  if (!instance) {
    instance = new Razorpay({
      key_id: publicEnv.razorpayKeyId,
      key_secret: serverEnv.razorpayKeySecret,
    });
  }
  return instance;
}

/**
 * Verify the payment signature Razorpay returns after checkout.
 * HMAC-SHA256 of `${order_id}|${payment_id}` keyed with the secret.
 */
export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  if (!serverEnv.razorpayKeySecret) return false;
  const expected = crypto
    .createHmac("sha256", serverEnv.razorpayKeySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  // Constant-time comparison to avoid timing attacks.
  const a = Buffer.from(expected);
  const b = Buffer.from(params.signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
