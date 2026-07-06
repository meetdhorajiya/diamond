import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { createAdminClient, DB_ID } from "@/lib/appwrite/server";
import { COLLECTIONS } from "@/lib/constants";
import { orderStatusSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Update an order's fulfilment status. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    const { databases } = createAdminClient();
    const doc = await databases.updateDocument(DB_ID, COLLECTIONS.orders, id, {
      status: parsed.data.status,
    });
    return NextResponse.json({ order: doc });
  } catch (err) {
    console.error("[admin/orders] update failed", err);
    return NextResponse.json({ error: "Could not update order" }, { status: 500 });
  }
}
