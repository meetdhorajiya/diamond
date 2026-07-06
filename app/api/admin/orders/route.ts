import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { dbConnect } from "@/lib/mongodb";
import { OrderModel, toDTOs } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import type { Order } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List all orders for the admin table (most recent first). */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  }

  try {
    await dbConnect();
    const docs = await OrderModel.find().sort({ createdAt: -1 }).limit(200).lean();
    // items/address are stored natively as objects — toDTO preserves them.
    return NextResponse.json({ orders: toDTOs<Order>(docs) });
  } catch (err) {
    console.error("[admin/orders] list failed", err);
    return NextResponse.json({ error: "Could not load orders" }, { status: 500 });
  }
}
