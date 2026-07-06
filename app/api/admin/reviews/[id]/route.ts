import { NextResponse } from "next/server";

import { dbConnect } from "@/lib/mongodb";
import { ReviewModel, toDTO } from "@/lib/models";
import { mongoEnabled } from "@/lib/env";
import { requireAdminApi } from "@/lib/admin/session";
import { recomputeProductRating } from "@/services/catalog";
import type { Review } from "@/types";

export const runtime = "nodejs";

/** Delete an inappropriate review, then recompute the product's rating. */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!mongoEnabled) {
    return NextResponse.json(
      { error: "Moderation is not available in demo mode." },
      { status: 503 },
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "Missing review id" }, { status: 400 });
  }

  try {
    await dbConnect();

    // Delete and read the review back so we know which product to recompute.
    const deleted = toDTO<Review>(await ReviewModel.findByIdAndDelete(id).lean());
    if (!deleted) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    await recomputeProductRating(deleted.productId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/reviews] delete failed:", err);
    return NextResponse.json({ error: "Could not delete review" }, { status: 500 });
  }
}
