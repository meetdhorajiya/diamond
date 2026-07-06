import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "@/lib/appwrite/server";
import { appwriteServerEnabled, razorpayEnabled } from "@/lib/env";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { verifyPaymentSchema } from "@/lib/validations";
import { getOrderById, markOrderPaid } from "@/services/orders";

export const runtime = "nodejs";

/**
 * Verify the Razorpay payment signature server-side, then confirm the order
 * and decrement stock. The order is only "generated" (confirmed) here.
 */
export async function POST(req: Request) {
  if (!appwriteServerEnabled || !razorpayEnabled) {
    return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });
  }

  const userId = await getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  let input;
  try {
    input = verifyPaymentSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid payment data" }, { status: 400 });
  }

  // 1) Cryptographic signature check.
  const valid = verifyRazorpaySignature({
    orderId: input.razorpay_order_id,
    paymentId: input.razorpay_payment_id,
    signature: input.razorpay_signature,
  });
  if (!valid) {
    return NextResponse.json({ error: "Payment verification failed" }, { status: 400 });
  }

  // 2) Integrity: the order must belong to this user and match the Razorpay order.
  const order = await getOrderById(input.appwriteOrderId);
  if (!order || order.userId !== userId || order.razorpayOrderId !== input.razorpay_order_id) {
    return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
  }

  // 3) Confirm + decrement stock (idempotent).
  await markOrderPaid(input.appwriteOrderId, input.razorpay_payment_id);

  return NextResponse.json({ ok: true, orderId: input.appwriteOrderId, orderNo: order.orderNo });
}
