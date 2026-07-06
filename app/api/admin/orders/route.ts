import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { createAdminClient, DB_ID, Query } from "@/lib/appwrite/server";
import { COLLECTIONS } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List all orders for the admin table (most recent first). */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { databases } = createAdminClient();
    const res = await databases.listDocuments(DB_ID, COLLECTIONS.orders, [
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]);
    return NextResponse.json({ orders: res.documents });
  } catch (err) {
    console.error("[admin/orders] list failed", err);
    return NextResponse.json({ error: "Could not load orders" }, { status: 500 });
  }
}
