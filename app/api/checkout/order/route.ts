import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/session";
import { mongoEnabled } from "@/lib/env";
import { createOrderSchema } from "@/lib/validations";
import { createPendingOrder, markOrderPaid } from "@/services/orders";

export const runtime = "nodejs";

/**
 * Place an order. Payments are a TEMPORARY dummy flow (no gateway): the customer
 * pays to the static UPI / card shown at checkout, so we create the order and
 * confirm it immediately (mark paid + decrement stock).
 */
export async function POST(req: Request) {
  if (!mongoEnabled) {
    return NextResponse.json(
      { error: "Ordering isn't available right now. Please try again later." },
      { status: 503 },
    );
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Please log in to continue" }, { status: 401 });

  let input;
  try {
    input = createOrderSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid order details" }, { status: 400 });
  }

  try {
    const { orderId, orderNo } = await createPendingOrder(userId, input);
    // Dummy payment: confirm the order right away (idempotent, decrements stock).
    await markOrderPaid(orderId);

    return NextResponse.json({ ok: true, orderId, orderNo });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not place your order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
