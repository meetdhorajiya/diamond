import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { dbConnect } from "@/lib/mongodb";
import { OrderModel, toDTO } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import { orderStatusSchema } from "@/lib/validations";
import type { Order } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Update an order's fulfilment status. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled) {
    return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = orderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    await dbConnect();
    const doc = await OrderModel.findByIdAndUpdate(
      id,
      { status: parsed.data.status },
      { new: true },
    ).lean();

    if (!doc) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // items/address are stored natively as objects — toDTO preserves them.
    return NextResponse.json({ order: toDTO<Order>(doc) });
  } catch (err) {
    console.error("[admin/orders] update failed", err);
    return NextResponse.json({ error: "Could not update order" }, { status: 500 });
  }
}
