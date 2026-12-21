import { NextResponse } from "next/server";
import { isDev, mongoEnabled } from "@/lib/env";
import { getDevUserOrders } from "@/lib/dev-store";
import { getSessionUserId } from "@/lib/session";
import { getUserOrders } from "@/services/orders";

export const runtime = "nodejs";

/** All of the caller's orders, newest first. */
export async function GET() {
  if (!mongoEnabled && !isDev) {
    return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  }

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  const orders = mongoEnabled ? await getUserOrders(userId) : await getDevUserOrders(userId);
  return NextResponse.json({ orders });
}
