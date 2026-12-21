import { NextResponse } from "next/server";
import { mongoEnabled } from "@/lib/env";
import { getSessionUserId } from "@/lib/session";
import { getUserOrders } from "@/services/orders";

export const runtime = "nodejs";

/** All of the caller's orders, newest first. */
export async function GET() {
  if (!mongoEnabled) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  const orders = await getUserOrders(userId);
  return NextResponse.json({ orders });
}
