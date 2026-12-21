import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/session";
import { isDev, mongoEnabled } from "@/lib/env";
import { createDevOrder } from "@/lib/dev-store";
import { createOrderSchema } from "@/lib/validations";
import { createPendingOrder, markOrderPaid } from "@/services/orders";
import { getSiteSettings } from "@/services/settings";

export const runtime = "nodejs";

/**
 * Place an order. Payments are a TEMPORARY dummy flow (no gateway): the customer
 * enters any test card / UPI details at checkout (nothing is validated - all
 * dummy payments are accepted), so we create the order and confirm it immediately
 * (mark paid + decrement stock).
 */
export async function POST(req: Request) {
  if (!mongoEnabled && !isDev) {
    return NextResponse.json(
      { error: "Ordering isn't available right now. Please try again later." },
      { status: 503 },
    );
  }

  // Emergency freeze: block new orders while the store is offline, even for a
  // checkout page that was already open when the admin flipped the switch.
  const { maintenanceMode, maintenanceMessage } = await getSiteSettings();
  if (maintenanceMode) {
    return NextResponse.json({ error: maintenanceMessage }, { status: 503 });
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
    if (!mongoEnabled) {
      const { orderId, orderNo } = await createDevOrder(userId, input);
      return NextResponse.json({ ok: true, orderId, orderNo });
    }

    const { orderId, orderNo } = await createPendingOrder(userId, input);
    // Dummy payment: confirm the order right away (idempotent, decrements stock).
    await markOrderPaid(orderId);

    return NextResponse.json({ ok: true, orderId, orderNo });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not place your order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
