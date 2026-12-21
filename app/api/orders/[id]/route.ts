import { NextResponse } from "next/server";
import { isDev, mongoEnabled } from "@/lib/env";
import { getDevOrderById } from "@/lib/dev-store";
import { getSessionUserId } from "@/lib/session";
import { getOrderById } from "@/services/orders";

export const runtime = "nodejs";

/** A single order, but only if it belongs to the caller. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!mongoEnabled && !isDev) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  const { id } = await params;
  const order = mongoEnabled ? await getOrderById(id) : await getDevOrderById(id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.userId !== userId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json({ order });
}
