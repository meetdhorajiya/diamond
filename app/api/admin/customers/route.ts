import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { adminListCustomers } from "@/lib/admin/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List customers with order count and paid-order spend aggregated per user. */
export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const customers = await adminListCustomers();
    return NextResponse.json({ customers });
  } catch (err) {
    console.error("[admin/customers] list failed", err);
    return NextResponse.json({ error: "Could not load customers" }, { status: 500 });
  }
}
