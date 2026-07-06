import { NextResponse } from "next/server";
import { getUserIdFromRequest } from "@/lib/appwrite/server";
import { appwriteServerEnabled, razorpayEnabled, publicEnv } from "@/lib/env";
import { getRazorpay } from "@/lib/razorpay";
import { createOrderSchema } from "@/lib/validations";
import { createPendingOrder, attachRazorpayOrder } from "@/services/orders";

export const runtime = "nodejs";

/** Create a pending order + a Razorpay order to charge against. */
export async function POST(req: Request) {
  if (!appwriteServerEnabled || !razorpayEnabled) {
    return NextResponse.json(
      { error: "Payments are not configured. Please try again later." },
      { status: 503 },
    );
  }

  const userId = await getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Please log in to continue" }, { status: 401 });

  let input;
  try {
    input = createOrderSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid order details" }, { status: 400 });
  }

  try {
    const { orderId, orderNo, amountPaise } = await createPendingOrder(userId, input);

    const razorpay = getRazorpay();
    if (!razorpay) throw new Error("Razorpay unavailable");
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: orderNo,
      notes: { appwriteOrderId: orderId, userId },
    });

    await attachRazorpayOrder(orderId, rzpOrder.id);

    return NextResponse.json({
      appwriteOrderId: orderId,
      razorpayOrderId: rzpOrder.id,
      amount: amountPaise,
      currency: "INR",
      keyId: publicEnv.razorpayKeyId,
      orderNo,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not start checkout";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
